/**
 * ==========================================================================
 * MOTOR DE SIMULACIÓN FÍSICA Y QUÍMICA - HYDROGUARD
 * Simulación en bucle cerrado (Feedback Loop) de un tanque de agua industrial
 * ==========================================================================
 */

class PIDController {
    constructor(kp, ki, kd, outputMin, outputMax, target) {
        this.kp = kp;
        this.ki = ki;
        this.kd = kd;
        this.outputMin = outputMin;
        this.outputMax = outputMax;
        this.target = target;
        
        this.integral = 0;
        this.prevError = 0;
    }
    
    update(currentValue, dt) {
        const error = this.target - currentValue;
        this.integral += error * dt;
        
        // Anti-windup
        const maxIntegral = 30.0;
        this.integral = Math.max(-maxIntegral, Math.min(maxIntegral, this.integral));
        
        const derivative = (error - this.prevError) / dt;
        this.prevError = error;
        
        let output = (this.kp * error) + (this.ki * this.integral) + (this.kd * derivative);
        return Math.max(this.outputMin, Math.min(this.outputMax, output));
    }
    
    reset() {
        this.integral = 0;
        this.prevError = 0;
    }
}

const WaterSystem = {
    // === ESTADO FÍSICO-QUÍMICO DEL SISTEMA MÓVIL ===
    // Tanque de Alimentación (Superior) - 500 L
    feedLevel: 75.0,          // % de llenado (0 - 100%)
    feedLiters: 375.0,        // Litros reales en tanque superior (0 - 500 L)
    feedCapacity: 500.0,      // Capacidad máxima tanque superior
    feedPh: 7.2,              // pH en tanque de alimentación
    feedTurbidity: 0.8,       // Turbidez en tanque de alimentación (NTU)

    // Tanque de Almacenamiento (Interno/Salida) - 500 L
    ph: 7.2,                  // Rango: 0 - 14 (pH final de salida)
    turbidity: 0.8,           // Rango: 0.1 - 20.0 NTU (Excelente < 1.0)
    level: 75.0,              // % de llenado (Para compatibilidad con UI antigua, mapeado a almacenamiento)
    liters: 375.0,            // Litros reales en tanque de almacenamiento
    capacity: 500.0,          // Capacidad máxima de almacenamiento

    // Calidad del Agua de Salida
    sterility: 100.0,         // % de desinfección microbiológica (0 - 100%)

    // === ENERGÍA SOLAR ===
    batteryCharge: 85.0,      // Carga de batería (%)
    batteryCharging: true,    // Estado de carga activa

    // === FLUJOS / ACTUADORES HIDRÁULICOS ===
    inletFlow: 3.0,           // Flujo hacia Tanque Alimentación (L/s)
    purificationFlow: 3.0,    // Flujo de transferencia/purificación (L/s)
    outletFlow: 3.0,          // Flujo hacia fuera del Tanque Almacenamiento (L/s)
    
    // === DOSIFICADORES QUÍMICOS ===
    acidDosing: false,        // Bomba dosificadora de Ácido activa (dosifica en el almacenamiento)
    alkalineDosing: false,    // Bomba dosificadora de Alcalino activa
    acidDosingRate: 0.0,      // Caudal dosificación proporcional (0 - 1)
    alkalineDosingRate: 0.0,  // Caudal dosificación proporcional (0 - 1)
    acidTank: 85.0,           // Porcentaje de químico disponible (%)
    alkalineTank: 90.0,       // Porcentaje de químico disponible (%)
    chemicalConsumptionRate: 0.25, // Consumo por segundo de inyección

    // === SISTEMAS DE FILTRADO MÓVIL (Foto) ===
    filterPreActive: false,    // Pre-filtros de Cartucho (Sedimento, Carbón Block, GAC)
    filterROActive: false,     // Membrana de Ósmosis Inversa (RO)
    filterUVActive: false,     // Esterilizador UV (Luz violeta)

    // Compatibilidad para UI antigua / lógica heredada
    get filterSandActive() { return this.filterPreActive; },
    set filterSandActive(val) { this.filterPreActive = val; },
    get filterCarbonActive() { return this.filterUVActive; },
    set filterCarbonActive(val) { this.filterUVActive = val; },

    // === CONTROLADORES PID DE BUCLE CERRADO ===
    feedLevelPID: new PIDController(0.5, 0.04, 0.15, 0.0, 10.0, 70.0),      // Control de inletFlow
    storageLevelPID: new PIDController(0.4, 0.03, 0.1, -5.0, 5.0, 70.0),    // Control de outletFlow (delta)
    phPID: new PIDController(1.8, 0.15, 0.3, -1.0, 1.0, 7.2),               // Control de dosing rates

    // === AUTOMATIZACIÓN (BUCLE CERRADO PID) ===
    autoMode: true,           // Control de bucle cerrado activo
    alarmActive: false,       // Estado de alarma general

    // === PARÁMETROS DEL AGUA DE ENTRADA (Afluente) ===
    inletPh: 7.2,
    inletTurbidity: 0.8,

    // === AJUSTES DE SIMULACIÓN ===
    dt: 0.2,                  // Intervalo de tiempo del frame físico (segundos)
    historyLog: [],           // Historial para reportes CSV

    // === INICIALIZACIÓN ===
    init() {
        console.log("Motor de simulación HydroGuard inicializado.");
        // Valores iniciales estables
        this.ph = 7.2;
        this.turbidity = 0.8;
        this.level = 75.0;
        this.liters = 375.0;
        this.feedLevel = 75.0;
        this.feedLiters = 375.0;
        this.sterility = 99.9;
        this.feedPh = 7.2;
        this.feedTurbidity = 0.8;
        this.purificationFlow = 3.0;

        // Registrar el estado inicial en el log histórico
        this.logState();
    },

    // === PASO DE SIMULACIÓN FÍSICA (Física de fluidos y mezclas) ===
    step() {
        const dt = this.dt;

        // --- 1. DINÁMICA DE FLUJOS Y NIVELES EN DOBLE TANQUE ---
        
        // El flujo de purificación se genera si hay agua en la alimentación y la bomba de purificación está activa
        let targetPurificationFlow = 0;
        if (this.feedLiters > 2 && (this.filterPreActive || this.filterROActive || this.filterUVActive)) {
            // Si hay alguna etapa de purificación encendida, la bomba de transferencia corre
            targetPurificationFlow = 3.5; // Caudal de purificación nominal (L/s)
        }
        
        // Suavizar cambios en el caudal de purificación
        this.purificationFlow = this.purificationFlow + (targetPurificationFlow - this.purificationFlow) * 0.3;
        if (this.purificationFlow < 0.05) this.purificationFlow = 0;

        // A. Cambios de volumen en Tanque de Alimentación (Superior)
        const netFeedFlow = this.inletFlow - this.purificationFlow;
        this.feedLiters = Math.max(0, Math.min(this.feedCapacity, this.feedLiters + netFeedFlow * dt));
        this.feedLevel = (this.feedLiters / this.feedCapacity) * 100;

        // B. Cambios de volumen en Tanque de Almacenamiento (Interno)
        const netStorageFlow = this.purificationFlow - this.outletFlow;
        this.liters = Math.max(0, Math.min(this.capacity, this.liters + netStorageFlow * dt));
        this.level = (this.liters / this.capacity) * 100;

        // Mapear alias de almacenamiento
        this.storageLiters = this.liters;
        this.storageLevel = this.level;

        // --- 2. DINÁMICA DE CALIDAD DEL AGUA EN TANQUE DE ALIMENTACIÓN (pH y Turbidez brutos) ---
        
        // Mezcla de pH en Alimentación al entrar agua del afluente
        if (this.inletFlow > 0 && this.feedLiters > 5) {
            const mixRatio = (this.inletFlow * dt) / this.feedLiters;
            this.feedPh = this.feedPh + (this.inletPh - this.feedPh) * mixRatio;
            this.feedTurbidity = this.feedTurbidity + (this.inletTurbidity - this.feedTurbidity) * mixRatio;
        }
        // Estabilización biológica lenta en alimentación
        this.feedPh = this.feedPh + (7.0 - this.feedPh) * 0.001 * dt;
        this.feedTurbidity = Math.max(0.2, this.feedTurbidity - 0.001 * dt);

        // --- 3. PROCESO DE FILTRACIÓN Y CALIDAD INTRATANQUE DE ALMACENAMIENTO ---
        
        // Turbidez y pH resultantes al pasar el agua por los filtros
        let purifiedTurbidity = this.feedTurbidity;
        let purifiedPh = this.feedPh;
        let treatmentSterility = 40.0; // Esterilidad base del afluente

        // A. Pre-filtros (Sedimento y Carbón): reduce turbidez gruesa en 65%
        if (this.filterPreActive) {
            purifiedTurbidity *= 0.35;
            treatmentSterility += 15.0;
        }

        // B. Membrana de Ósmosis Inversa (RO): reduce turbidez disuelta en 92% y regula pH a neutro
        if (this.filterROActive) {
            purifiedTurbidity *= 0.08;
            purifiedPh = purifiedPh + (7.1 - purifiedPh) * 0.92;
            treatmentSterility += 25.0;
        }

        // C. Lámpara UV: esterilización microbiana completa al 99.9%
        if (this.filterUVActive) {
            treatmentSterility += 20.0;
            if (treatmentSterility > 99.9) treatmentSterility = 99.9;
        }

        // Asegurar límites de esterilidad
        treatmentSterility = Math.min(99.9, Math.max(20.0, treatmentSterility));

        // Mezclar el agua tratada en el Tanque de Almacenamiento (Salida)
        if (this.purificationFlow > 0 && this.liters > 5) {
            const mixRatio = (this.purificationFlow * dt) / this.liters;
            this.ph = this.ph + (purifiedPh - this.ph) * mixRatio;
            this.turbidity = this.turbidity + (purifiedTurbidity - this.turbidity) * mixRatio;
            this.sterility = this.sterility + (treatmentSterility - this.sterility) * mixRatio;
        }

        // Efecto del Dosificador Ácido (HCl) en el Almacenamiento (Post-tratamiento)
        if (this.acidDosing && this.acidTank > 0) {
            const rate = typeof this.acidDosingRate === 'number' ? this.acidDosingRate : 1.0;
            this.ph = Math.max(0, this.ph - 0.3 * rate * dt);
            this.acidTank = Math.max(0, this.acidTank - this.chemicalConsumptionRate * rate * dt);
        }

        // Efecto del Dosificador Alcalino (NaOH) en el Almacenamiento (Post-tratamiento)
        if (this.alkalineDosing && this.alkalineTank > 0) {
            const rate = typeof this.alkalineDosingRate === 'number' ? this.alkalineDosingRate : 1.0;
            this.ph = Math.min(14, this.ph + 0.3 * rate * dt);
            this.alkalineTank = Math.max(0, this.alkalineTank - this.chemicalConsumptionRate * rate * dt);
        }

        // Estabilización natural lenta en almacenamiento
        if (!this.acidDosing && !this.alkalineDosing) {
            this.ph = this.ph + (7.1 - this.ph) * 0.005 * dt;
        }
        this.turbidity = Math.max(0.1, this.turbidity - 0.002 * dt);
        this.sterility = Math.max(20.0, this.sterility - 0.01 * dt);

        // 4. BUCLE DE CONTROL AUTOMÁTICO (Retroalimentación de IA)
        if (this.autoMode) {
            this.runAutoRegulation(dt);
        }

        // --- 5. SIMULACIÓN DE ENERGÍA Y BATERÍA SOLAR ---
        const sysHour = new Date().getHours();
        // Carga solar activa entre las 6 AM y las 6 PM
        this.batteryCharging = sysHour >= 6 && sysHour < 18;
        
        let batteryRate = -0.01; // Consumo pasivo base
        
        // Consumo dinámico por bombas
        if (this.inletFlow > 0.1) batteryRate -= 0.02 * (this.inletFlow / 3.0);
        if (this.purificationFlow > 0.1) batteryRate -= 0.035 * (this.purificationFlow / 3.0);
        if (this.outletFlow > 0.1) batteryRate -= 0.015 * (this.outletFlow / 3.0);
        
        // Consumo de esterilizador UV
        if (this.filterUVActive) batteryRate -= 0.02;
        
        // Carga del panel solar
        if (this.batteryCharging) {
            const solarFactor = Math.max(0, 1 - Math.abs(sysHour - 12) / 6);
            batteryRate += 0.12 * solarFactor; // Generación solar máxima
        }
        
        this.batteryCharge = Math.max(0.0, Math.min(100.0, this.batteryCharge + batteryRate * dt));

        // Guardar registro de estado cada 5 segundos (25 ticks)
        if (typeof this.ticks === 'undefined') this.ticks = 0;
        this.ticks++;
        if (this.ticks % 25 === 0) {
            this.logState();
        }
    },

    // === SISTEMA DE AUTO-REGULACIÓN POR CONTROLADOR PID (BUCLE CERRADO) ===
    runAutoRegulation(dt) {
        // A. Control de Nivel Automático por PID
        
        // 1. Tanque de Alimentación (Controla inletFlow)
        this.inletFlow = this.feedLevelPID.update(this.feedLevel, dt);

        // 2. Tanque de Almacenamiento (Controla delta de outletFlow)
        if (this.level > 90) {
            // Protección por desborde
            this.filterPreActive = false;
            this.filterROActive = false;
            this.filterUVActive = false;
            this.outletFlow = Math.min(10.0, this.outletFlow + 0.5 * dt);
            this.storageLevelPID.reset();
        } else if (this.level < 15) {
            // Protección por nivel bajo
            this.filterPreActive = true;
            this.outletFlow = Math.max(0.0, this.outletFlow - 1.0 * dt);
            this.storageLevelPID.reset();
        } else {
            // Regulación PID normal
            // El almacenamiento tiene una salida nominal de 3.0 L/s, ajustada por la salida del PID (storageLevelPID)
            const levelOutput = this.storageLevelPID.update(this.level, dt);
            this.outletFlow = Math.max(0.5, Math.min(10.0, 3.0 - levelOutput));

            // Si hay espacio en almacenamiento, activar purificación si se requiere tratamiento
            if (this.level < 85 && this.feedLiters > 10) {
                this.filterPreActive = true;
            }
        }

        // B. Control de Calidad Automático (Filtros y UV)
        if (this.feedTurbidity > 2.0) {
            this.filterPreActive = true;
            this.filterROActive = true;
        } else if (this.feedTurbidity <= 0.8) {
            this.filterROActive = false;
        }
        
        // El UV siempre se activa en automático para asegurar desinfección
        this.filterUVActive = true;

        // C. Control de pH Automático por PID (Dosificación en Almacenamiento)
        const phOutput = this.phPID.update(this.ph, dt);
        const deadband = 0.02; // Banda muerta pequeña para evitar micro-oscilaciones

        if (phOutput < -deadband) {
            // pH es alto (alcalino) -> Inyectar Ácido
            this.acidDosing = this.acidTank > 0;
            this.alkalineDosing = false;
            this.acidDosingRate = Math.min(1.0, Math.abs(phOutput)); // Proporcional
            this.alkalineDosingRate = 0.0;
        } else if (phOutput > deadband) {
            // pH es bajo (ácido) -> Inyectar Alcalino
            this.alkalineDosing = this.alkalineTank > 0;
            this.acidDosing = false;
            this.alkalineDosingRate = Math.min(1.0, phOutput); // Proporcional
            this.acidDosingRate = 0.0;
        } else {
            // pH dentro del rango ideal
            this.acidDosing = false;
            this.alkalineDosing = false;
            this.acidDosingRate = 0.0;
            this.alkalineDosingRate = 0.0;
        }
    },

    // === DESENCADENADORES DE ESCENARIOS DE CONTINGENCIA ===
    triggerContingency(type) {
        switch(type) {
            case 'heavy-rain':
                // Lluvia torrencial aumenta turbidez a 18 NTU e ingresa flujo masivo a 8 L/s con pH ligeramente ácido
                this.inletPh = 6.2;
                this.inletTurbidity = 18.0;
                this.inletFlow = 8.0;
                this.outletFlow = 1.5;
                this.autoMode = true; // Forzar control automático para ver la respuesta
                break;

            case 'chemical-acid':
                // Derrame de ácido clorhídrico en el afluente de entrada
                this.inletPh = 2.0;
                this.inletFlow = 4.0;
                break;

            case 'chemical-alkaline':
                // Derrame de químico altamente alcalino (lejía/sosa)
                this.inletPh = 12.0;
                this.inletFlow = 4.0;
                break;

            case 'leak':
                // Fuga masiva abriendo la válvula de salida al máximo y cerrando entrada
                this.inletFlow = 0.5;
                this.outletFlow = 9.0;
                break;

            case 'reset':
                // Restablecer todas las condiciones a los óptimos de fábrica
                this.ph = 7.2;
                this.turbidity = 0.8;
                this.level = 75.0;
                this.liters = 375.0;
                this.feedLevel = 75.0;
                this.feedLiters = 375.0;
                this.inletFlow = 3.0;
                this.outletFlow = 3.0;
                this.purificationFlow = 3.0;
                this.inletPh = 7.2;
                this.inletTurbidity = 0.8;
                this.feedPh = 7.2;
                this.feedTurbidity = 0.8;
                this.sterility = 99.9;
                this.acidDosing = false;
                this.alkalineDosing = false;
                this.filterPreActive = false;
                this.filterROActive = false;
                this.filterUVActive = false;
                this.acidTank = 100.0;
                this.alkalineTank = 100.0;
                this.autoMode = true;
                this.alarmActive = false;
                this.batteryCharge = 85.0;
                this.batteryCharging = true;
                // Reiniciar integrales y errores de los PIDs
                this.feedLevelPID.reset();
                this.storageLevelPID.reset();
                this.phPID.reset();
                break;
        }
    },

    // === BITÁCORA DE EVENTOS FÍSICOS ===
    logState() {
        const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
        const snapshot = {
            timestamp,
            ph: this.ph.toFixed(2),
            turbidity: this.turbidity.toFixed(2),
            sterility: this.sterility.toFixed(1) + '%',
            feedLevel: this.feedLevel.toFixed(1) + '%',
            storageLevel: this.level.toFixed(1) + '%',
            inletFlow: this.inletFlow.toFixed(1),
            outletFlow: this.outletFlow.toFixed(1),
            purificationFlow: this.purificationFlow.toFixed(1),
            stagesActive: (this.filterPreActive ? 'Pre-Filtros' : '') + (this.filterROActive ? '+RO' : '') + (this.filterUVActive ? '+UV' : '') || 'Ninguno',
            autoMode: this.autoMode ? 'Activa' : 'Manual',
            dosing: this.acidDosing ? 'Ácido' : (this.alkalineDosing ? 'Alcalino' : 'Inactivo')
        };
        
        this.historyLog.push(snapshot);
        // Limitar logs históricos a las últimas 100 entradas para evitar sobrecarga de memoria
        if (this.historyLog.length > 100) {
            this.historyLog.shift();
        }
    },

    // === EXPORTACIÓN DE LOGS A CSV ===
    getCSVData() {
        if (this.historyLog.length === 0) return '';
        
        const headers = Object.keys(this.historyLog[0]).join(',');
        const rows = this.historyLog.map(log => 
            Object.values(log).join(',')
        );
        
        return [headers, ...rows].join('\n');
    }
};

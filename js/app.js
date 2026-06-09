/**
 * ==========================================================================
 * ORQUESTADOR PRINCIPAL - HYDROGUARD
 * Integración de UI, Simulación, Eventos, Bitácora e Indicadores visuales
 * ==========================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
    // === ELEMENTOS DEL DOM ===
    const elements = {
        // Reloj & Cabecera
        clock: document.getElementById("live-clock"),
        systemStatusText: document.getElementById("system-status-text"),
        systemPulse: document.getElementById("system-pulse"),

        // Sensor de pH
        valPh: document.getElementById("val-ph"),
        gaugePhProgress: document.getElementById("gauge-ph-progress"),
        pillPh: document.getElementById("pill-ph"),
        feedbackPh: document.getElementById("feedback-ph"),

        // Sensor de Turbidez
        valTurb: document.getElementById("val-turb"),
        turbParticles: document.getElementById("turb-particles"),
        turbVisualizer: document.getElementById("turb-visualizer"),
        pillTurb: document.getElementById("pill-turb"),
        feedbackTurb: document.getElementById("feedback-turb"),

        // Niveles
        valFeedPercent: document.getElementById("val-feed-percent"),
        valFeedLiters: document.getElementById("val-feed-liters"),
        tankFeedFill: document.getElementById("tank-feed-fill"),
        valStoragePercent: document.getElementById("val-storage-percent"),
        valStorageLiters: document.getElementById("val-storage-liters"),
        tankStorageFill: document.getElementById("tank-storage-fill"),
        pillLevel: document.getElementById("pill-level"),
        feedbackLevel: document.getElementById("feedback-level"),

        // Actuadores & Controles
        toggleAutoMode: document.getElementById("toggle-auto-mode"),
        hydraulicFlow: document.getElementById("hydraulic-flow"),
        
        progressInlet: document.getElementById("progress-inlet"),
        valInletFlow: document.getElementById("val-inlet-flow"),
        sliderInlet: document.getElementById("slider-inlet"),
        
        progressPurification: document.getElementById("progress-purification"),
        valPurificationFlow: document.getElementById("val-purification-flow"),

        progressOutlet: document.getElementById("progress-outlet"),
        valOutletFlow: document.getElementById("val-outlet-flow"),
        sliderOutlet: document.getElementById("slider-outlet"),

        // PID Panel
        pidSettingsPanel: document.getElementById("pid-settings-panel"),
        btnTogglePidDetails: document.getElementById("btn-toggle-pid-details"),
        pidLevelKp: document.getElementById("pid-level-kp"),
        pidLevelKi: document.getElementById("pid-level-ki"),
        pidLevelKd: document.getElementById("pid-level-kd"),
        pidLevelError: document.getElementById("pid-level-error"),
        pidPhKp: document.getElementById("pid-ph-kp"),
        pidPhKi: document.getElementById("pid-ph-ki"),
        pidPhKd: document.getElementById("pid-ph-kd"),
        pidPhError: document.getElementById("pid-ph-error"),

        batteryPercent: document.getElementById("battery-percent"),
        batteryBar: document.getElementById("battery-bar"),
        batteryIcon: document.getElementById("battery-icon"),
        batteryChargeIcon: document.getElementById("battery-charge-icon"),
        batteryStatusText: document.getElementById("battery-status-text"),
        batteryStatusBadge: document.getElementById("battery-status-badge"),
        gpsCoords: document.getElementById("gps-coords"),
        currentDay: document.getElementById("current-day"),

        filterStatus: document.getElementById("filter-status"),
        btnFilterPre: document.getElementById("btn-filter-pre"),
        statusFilterPre: document.getElementById("status-filter-pre"),
        btnFilterRO: document.getElementById("btn-filter-ro"),
        statusFilterRO: document.getElementById("status-filter-ro"),
        btnFilterUV: document.getElementById("btn-filter-uv"),
        statusFilterUV: document.getElementById("status-filter-uv"),
        sterilizationBadge: document.getElementById("sterilization-badge"),
        
        // SVG Elements
        svgFeedWater: document.getElementById("svg-feed-water"),
        svgStorageWater: document.getElementById("svg-storage-water"),
        svgUvGlow: document.getElementById("svg-uv-glow"),
        svgUvLed: document.getElementById("svg-uv-led"),
        
        svgPipeInlet: document.getElementById("svg-pipe-inlet"),
        svgPipeFeed: document.getElementById("svg-pipe-feed"),
        svgPipeFiltersToRo: document.getElementById("svg-pipe-filters-to-ro"),
        svgPipeRoToUv: document.getElementById("svg-pipe-ro-to-uv"),
        svgPipeUvToStorage: document.getElementById("svg-pipe-uv-to-storage"),
        svgPipeOutlet: document.getElementById("svg-pipe-outlet"),
        
        svgFilterSediment: document.getElementById("svg-filter-sediment"),
        svgFilterCarbonBlock: document.getElementById("svg-filter-carbon-block"),
        svgFilterGac: document.getElementById("svg-filter-gac"),
        svgFilterDi: document.getElementById("svg-filter-di"),
        svgRoMembrane: document.getElementById("svg-ro-membrane"),
        svgUvSterilizer: document.getElementById("svg-uv-sterilizer"),

        // Contingencias
        simHeavyRain: document.getElementById("sim-heavy-rain"),
        simChemicalAcid: document.getElementById("sim-chemical-acid"),
        simChemicalAlkaline: document.getElementById("sim-chemical-alkaline"),
        simLeak: document.getElementById("sim-leak"),
        simReset: document.getElementById("sim-reset"),

        // Gráficos y Bitácora
        chartTabs: document.querySelectorAll(".chart-tab"),
        btnExportCsv: document.getElementById("btn-export-csv"),
        systemLogs: document.getElementById("system-logs"),

        // Alarma Overlay
        criticalAlarmOverlay: document.getElementById("critical-alarm-overlay"),
        alarmDetails: document.getElementById("alarm-details"),
        btnMuteAlarm: document.getElementById("btn-mute-alarm"),
        btnOverrideSystem: document.getElementById("btn-override-system"),
    };

    // === INICIALIZACIÓN DEL SISTEMA ===
    WaterSystem.init();
    initializeChart('ph'); // Inicializar Chart.js con la pestaña pH activa
    lucide.createIcons();   // Generar íconos premium
    createBackgroundParticles(); // Partículas flotantes de fondo
    
    // Cargar valores PID iniciales en los inputs de sintonización
    elements.pidLevelKp.value = WaterSystem.feedLevelPID.kp;
    elements.pidLevelKi.value = WaterSystem.feedLevelPID.ki;
    elements.pidLevelKd.value = WaterSystem.feedLevelPID.kd;
    elements.pidPhKp.value = WaterSystem.phPID.kp;
    elements.pidPhKi.value = WaterSystem.phPID.ki;
    elements.pidPhKd.value = WaterSystem.phPID.kd;
    
    // Iniciar con logs de bienvenida en la bitácora
    logToConsole("Iniciando Sistema de Monitoreo HydroGuard v1.4...", "info");


    // Variables internas de control de alarmas y notificaciones
    let alarmMuted = false;
    let systemAlarmActive = false;
    let alarmReason = "";
    
    // Bandera para disparar confeti si el agua se limpia después de estar en peligro
    let waterWasDangerouslyBad = false;
    let ticksOptimal = 0;

    // === BUCLE DE TIEMPO REAL (Ticks cada 200ms para actualizaciones a 5Hz) ===
    setInterval(() => {
        // 1. Ejecutar paso del motor de simulación
        WaterSystem.step();

        // 2. Renderizar UI
        updateUI();

        // 3. Evaluar alertas del sistema
        checkSystemAlarms();

        // 4. Actualizar gráfico en tiempo real
        updateChartData(WaterSystem.ph, WaterSystem.turbidity, WaterSystem.level);

        // 5. Reloj Dinámico
        updateClock();
    }, 200);

    // === RELOJ DINÁMICO ===
    function updateClock() {
        const now = new Date();
        elements.clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    // === PARTÍCULAS FLOTANTES DE FONDO ===
    function createBackgroundParticles() {
        const container = document.getElementById("particle-container");
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement("div");
            particle.className = "bubble";
            particle.style.left = `${Math.random() * 100}vw`;
            particle.style.width = `${Math.random() * 8 + 4}px`;
            particle.style.height = particle.style.width;
            particle.style.animationDuration = `${Math.random() * 12 + 6}s`;
            particle.style.animationDelay = `${Math.random() * 8}s`;
            particle.style.opacity = `${Math.random() * 0.15 + 0.05}`;
            container.appendChild(particle);
        }
    }

    // === FUNCIÓN DE ACTUALIZACIÓN DE LA UI ===
    function updateUI() {
        // --- SENSOR DE PH ---
        const phVal = WaterSystem.ph;
        elements.valPh.textContent = phVal.toFixed(2);
        
        const maxOffset = 251.2;
        const phPercent = phVal / 14.0;
        elements.gaugePhProgress.style.strokeDashoffset = maxOffset - (phPercent * maxOffset);

        elements.pillPh.className = "status-pill";
        if (phVal < 5.5) {
            elements.pillPh.classList.add("status-critical");
            elements.pillPh.textContent = "Ácido Crítico";
            elements.feedbackPh.textContent = "¡Agua corrosiva! Inyectando alcalino.";
            elements.gaugePhProgress.style.stroke = "var(--accent-red)";
        } else if (phVal < 6.8) {
            elements.pillPh.classList.add("status-warning");
            elements.pillPh.textContent = "Ligeramente Ácido";
            elements.feedbackPh.textContent = "pH bajo. Dosificación compensatoria.";
            elements.gaugePhProgress.style.stroke = "var(--accent-amber)";
        } else if (phVal > 9.0) {
            elements.pillPh.classList.add("status-critical");
            elements.pillPh.textContent = "Alcalino Crítico";
            elements.feedbackPh.textContent = "¡pH muy alto! Inyectando ácido.";
            elements.gaugePhProgress.style.stroke = "var(--accent-red)";
        } else if (phVal > 7.5) {
            elements.pillPh.classList.add("status-warning");
            elements.pillPh.textContent = "Ligeramente Alcalino";
            elements.feedbackPh.textContent = "pH alto. Dosificación compensatoria.";
            elements.gaugePhProgress.style.stroke = "var(--accent-amber)";
        } else {
            elements.pillPh.classList.add("status-neutral");
            elements.pillPh.textContent = "Neutro (Óptimo)";
            elements.feedbackPh.textContent = "Agua equilibrada y segura para consumo.";
            elements.gaugePhProgress.style.stroke = "var(--accent-emerald)";
        }

        // --- SENSOR DE TURBIDEZ ---
        const turbVal = WaterSystem.turbidity;
        elements.valTurb.textContent = turbVal.toFixed(2);

        // Cambiar dinámicamente la claridad del visualizador y partículas flotantes
        updateTurbidityVisualizer(turbVal);

        elements.pillTurb.className = "status-pill";
        if (turbVal > 4.5) {
            elements.pillTurb.classList.add("status-critical");
            elements.pillTurb.textContent = "Muy Turbio";
            elements.feedbackTurb.textContent = "Filtración funcionando al máximo";
        } else if (turbVal > 1.5) {
            elements.pillTurb.classList.add("status-warning");
            elements.pillTurb.textContent = "Moderado";
            elements.feedbackTurb.textContent = "Sensores reportan sólidos suspendidos";
        } else {
            elements.pillTurb.classList.add("status-excellent");
            elements.pillTurb.textContent = "Excelente";
            elements.feedbackTurb.textContent = "Agua ultra pura filtrada";
        }

        // --- SENSOR DE NIVEL DE TANQUES (DOBLE TANQUE) ---
        const feedLevelVal = WaterSystem.feedLevel;
        const storageLevelVal = WaterSystem.level; // level es almacenamiento

        // Tanque Alimentación (Sup.)
        elements.valFeedPercent.textContent = `${feedLevelVal.toFixed(1)}%`;
        elements.valFeedLiters.textContent = `${Math.round(WaterSystem.feedLiters).toLocaleString()} L`;
        elements.tankFeedFill.style.height = `${feedLevelVal}%`;

        // Tanque Almacenamiento (Int.)
        elements.valStoragePercent.textContent = `${storageLevelVal.toFixed(1)}%`;
        elements.valStorageLiters.textContent = `${Math.round(WaterSystem.liters).toLocaleString()} L`;
        elements.tankStorageFill.style.height = `${storageLevelVal}%`;

        // SVG Levels: Tanque superior (Y va de 45 a 115, alto es 70. Nivel 100% -> Y=45, H=70; Nivel 0% -> Y=115, H=0)
        const feedHeight = (feedLevelVal / 100) * 70;
        elements.svgFeedWater.setAttribute("height", feedHeight);
        elements.svgFeedWater.setAttribute("y", 115 - feedHeight);

        // SVG Levels: Tanque inferior (Y va de 180 a 275, alto es 95. Nivel 100% -> Y=180, H=95; Nivel 0% -> Y=275, H=0)
        const storageHeight = (storageLevelVal / 100) * 95;
        elements.svgStorageWater.setAttribute("height", storageHeight);
        elements.svgStorageWater.setAttribute("y", 275 - storageHeight);

        elements.pillLevel.className = "status-pill";
        if (feedLevelVal > 92 || storageLevelVal > 92) {
            elements.pillLevel.classList.add("status-critical");
            elements.pillLevel.textContent = "Desborde Eminente";
            elements.feedbackLevel.textContent = "¡Cierre de compuertas y detención de bombas!";
        } else if (feedLevelVal < 12 || storageLevelVal < 12) {
            elements.pillLevel.classList.add("status-critical");
            elements.pillLevel.textContent = "Críticamente Bajo";
            elements.feedbackLevel.textContent = "Suministro masivo requerido";
        } else if (feedLevelVal > 85 || storageLevelVal > 85 || feedLevelVal < 25 || storageLevelVal < 25) {
            elements.pillLevel.classList.add("status-warning");
            elements.pillLevel.textContent = "Aviso de Nivel";
            elements.feedbackLevel.textContent = "Niveles saliendo de parámetros de control";
        } else {
            elements.pillLevel.classList.add("status-neutral");
            elements.pillLevel.textContent = "Óptimo";
            elements.feedbackLevel.textContent = "Ambos tanques en volumen seguro";
        }

        // --- CONTROLES Y ACTUADORES ---
        // Sincronizar inputs deslizantes (sliders) si el control automático no los está pisando,
        // o si están en modo automático mostrar sus valores en tiempo real.
        elements.valInletFlow.textContent = `${WaterSystem.inletFlow.toFixed(1)} L/s`;
        elements.sliderInlet.value = WaterSystem.inletFlow;
        elements.sliderInlet.disabled = WaterSystem.autoMode;
        elements.progressInlet.style.width = `${(WaterSystem.inletFlow / 20) * 100}%`;

        if (elements.valOutletFlow) {
            elements.valOutletFlow.textContent = `${WaterSystem.outletFlow.toFixed(1)} L/s`;
        }
        if (elements.sliderOutlet) {
            elements.sliderOutlet.value = WaterSystem.outletFlow;
            elements.sliderOutlet.disabled = WaterSystem.autoMode;
        }
        if (elements.progressOutlet) {
            elements.progressOutlet.style.width = `${(WaterSystem.outletFlow / 20) * 100}%`;
        }

        // Sincronizar el badge de flujo hidráulico
        if (WaterSystem.inletFlow === 0 && WaterSystem.outletFlow === 0) {
            elements.hydraulicFlow.className = "badge";
            elements.hydraulicFlow.textContent = "Flujo: Inactivo";
        } else {
            const flowDiff = Math.abs(WaterSystem.inletFlow - WaterSystem.outletFlow);
            if (flowDiff < 0.2) {
                elements.hydraulicFlow.className = "badge-active active";
                elements.hydraulicFlow.textContent = "Flujo: Balanceado";
            } else {
                elements.hydraulicFlow.className = "badge-active";
                elements.hydraulicFlow.textContent = "Flujo: Dinámico";
            }
        }



        // Filtros (Sistema Móvil: Pre-filtros, RO, UV)
        
        // 1. Pre-filtros
        if (WaterSystem.filterPreActive) {
            elements.btnFilterPre.classList.add("active");
            elements.statusFilterPre.textContent = "ACTIVO";
            elements.svgFilterSediment.classList.add("active");
            elements.svgFilterCarbonBlock.classList.add("active");
            elements.svgFilterGac.classList.add("active");
            elements.svgFilterDi.classList.add("active");
        } else {
            elements.btnFilterPre.classList.remove("active");
            elements.statusFilterPre.textContent = "DESACTIVADO";
            elements.svgFilterSediment.classList.remove("active");
            elements.svgFilterCarbonBlock.classList.remove("active");
            elements.svgFilterGac.classList.remove("active");
            elements.svgFilterDi.classList.remove("active");
        }

        // 2. Ósmosis Inversa (RO)
        if (WaterSystem.filterROActive) {
            elements.btnFilterRO.classList.add("active");
            elements.statusFilterRO.textContent = "ACTIVO";
            elements.svgRoMembrane.classList.add("active");
        } else {
            elements.btnFilterRO.classList.remove("active");
            elements.statusFilterRO.textContent = "DESACTIVADO";
            elements.svgRoMembrane.classList.remove("active");
        }

        // 3. Esterilización UV
        if (WaterSystem.filterUVActive) {
            elements.btnFilterUV.classList.add("active");
            elements.statusFilterUV.textContent = "ACTIVO";
            elements.svgUvGlow.style.opacity = "1";
            elements.svgUvLed.classList.add("uv-led-active");
            elements.svgUvSterilizer.classList.add("active");
        } else {
            elements.btnFilterUV.classList.remove("active");
            elements.statusFilterUV.textContent = "DESACTIVADO";
            elements.svgUvGlow.style.opacity = "0";
            elements.svgUvLed.classList.remove("uv-led-active");
            elements.svgUvSterilizer.classList.remove("active");
        }

        // Estado General de Purificación
        if (WaterSystem.filterPreActive || WaterSystem.filterROActive || WaterSystem.filterUVActive) {
            elements.filterStatus.className = "badge-active active";
            elements.filterStatus.textContent = "Purificación Activa";
        } else {
            elements.filterStatus.className = "badge";
            elements.filterStatus.textContent = "Inactivo";
        }

        // Badge de Esterilización
        elements.sterilizationBadge.textContent = `Estéril: ${WaterSystem.sterility.toFixed(1)}%`;
        if (WaterSystem.sterility > 95.0) {
            elements.sterilizationBadge.style.color = "var(--accent-emerald)";
            elements.sterilizationBadge.style.borderColor = "rgba(0, 230, 118, 0.2)";
            elements.sterilizationBadge.style.background = "rgba(0, 230, 118, 0.08)";
        } else if (WaterSystem.sterility > 75.0) {
            elements.sterilizationBadge.style.color = "var(--accent-cyan)";
            elements.sterilizationBadge.style.borderColor = "rgba(0, 240, 255, 0.2)";
            elements.sterilizationBadge.style.background = "rgba(0, 240, 255, 0.08)";
        } else {
            elements.sterilizationBadge.style.color = "var(--accent-purple)";
            elements.sterilizationBadge.style.borderColor = "rgba(168, 85, 247, 0.2)";
            elements.sterilizationBadge.style.background = "rgba(168, 85, 247, 0.08)";
        }

        // --- DINÁMICA DE TUBERÍAS ANIMADAS (Flujo de Agua) ---
        // Tubo 1: Entrada -> Tanque Superior
        if (WaterSystem.inletFlow > 0.1) {
            elements.svgPipeInlet.className.baseVal = "flow-active";
            elements.svgPipeInlet.style.animationDuration = `${3.0 / WaterSystem.inletFlow}s`;
        } else {
            elements.svgPipeInlet.className.baseVal = "";
        }

        // Tubo 2: Tanque Superior -> Entrada Filtros
        if (WaterSystem.purificationFlow > 0.1) {
            elements.svgPipeFeed.className.baseVal = "flow-active";
            elements.svgPipeFeed.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else {
            elements.svgPipeFeed.className.baseVal = "";
        }

        // Tubo 3: Filtros -> RO
        if (WaterSystem.purificationFlow > 0.1 && WaterSystem.filterPreActive) {
            elements.svgPipeFiltersToRo.className.baseVal = "flow-active-clean";
            elements.svgPipeFiltersToRo.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else if (WaterSystem.purificationFlow > 0.1) {
            elements.svgPipeFiltersToRo.className.baseVal = "flow-active";
            elements.svgPipeFiltersToRo.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else {
            elements.svgPipeFiltersToRo.className.baseVal = "";
        }

        // Tubo 4: RO -> UV
        if (WaterSystem.purificationFlow > 0.1 && WaterSystem.filterROActive) {
            elements.svgPipeRoToUv.className.baseVal = "flow-active-clean";
            elements.svgPipeRoToUv.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else if (WaterSystem.purificationFlow > 0.1) {
            elements.svgPipeRoToUv.className.baseVal = "flow-active";
            elements.svgPipeRoToUv.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else {
            elements.svgPipeRoToUv.className.baseVal = "";
        }

        // Tubo 5: UV -> Tanque Almacenamiento
        if (WaterSystem.purificationFlow > 0.1 && WaterSystem.filterUVActive) {
            elements.svgPipeUvToStorage.className.baseVal = "flow-active-uv";
            elements.svgPipeUvToStorage.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else if (WaterSystem.purificationFlow > 0.1) {
            elements.svgPipeUvToStorage.className.baseVal = "flow-active";
            elements.svgPipeUvToStorage.style.animationDuration = `${3.0 / WaterSystem.purificationFlow}s`;
        } else {
            elements.svgPipeUvToStorage.className.baseVal = "";
        }

        // Tubo 6: Tanque Almacenamiento -> Outlet
        if (WaterSystem.outletFlow > 0.1 && WaterSystem.level > 1) {
            elements.svgPipeOutlet.className.baseVal = "flow-active-clean";
            elements.svgPipeOutlet.style.animationDuration = `${3.0 / WaterSystem.outletFlow}s`;
        } else {
            elements.svgPipeOutlet.className.baseVal = "";
        }

        // --- REPORTES EN TIEMPO REAL DEL BUCLÉ PID ---
        if (elements.pidSettingsPanel.style.display === "block") {
            const feedErr = 70.0 - WaterSystem.feedLevel;
            const phErr = 7.2 - WaterSystem.ph;
            
            elements.pidLevelError.textContent = `Error: ${feedErr > 0 ? '+' : ''}${feedErr.toFixed(1)}%`;
            elements.pidPhError.textContent = `Error: ${phErr > 0 ? '+' : ''}${phErr.toFixed(2)}`;
        }

        // --- 5. ENERGÍA Y TELEMETRÍA ---
        if (elements.batteryPercent) {
            const charge = WaterSystem.batteryCharge;
            elements.batteryPercent.textContent = `${charge.toFixed(1)}%`;
            elements.batteryBar.style.width = `${charge}%`;
            
            // Colores e íconos dinámicos según nivel de carga
            if (charge > 50) {
                elements.batteryIcon.style.color = "var(--accent-emerald)";
                elements.batteryBar.style.background = "var(--grad-emerald)";
                elements.batteryBar.style.boxShadow = "0 0 6px rgba(0, 230, 118, 0.35)";
            } else if (charge > 20) {
                elements.batteryIcon.style.color = "var(--accent-amber)";
                elements.batteryBar.style.background = "linear-gradient(135deg, #ffb300 0%, #ff8f00 100%)";
                elements.batteryBar.style.boxShadow = "0 0 6px rgba(255, 179, 0, 0.35)";
            } else {
                elements.batteryIcon.style.color = "var(--accent-red)";
                elements.batteryBar.style.background = "var(--grad-alert)";
                elements.batteryBar.style.boxShadow = "0 0 6px rgba(255, 61, 0, 0.5)";
            }

            // Mostrar rayo de carga y cambiar texto
            if (WaterSystem.batteryCharging) {
                elements.batteryChargeIcon.style.display = "block";
                elements.batteryStatusText.textContent = "Cargando desde panel solar";
                elements.batteryStatusBadge.className = "badge-active active";
                elements.batteryStatusBadge.textContent = "Solar Activa";
            } else {
                elements.batteryChargeIcon.style.display = "none";
                elements.batteryStatusText.textContent = "Descargando batería";
                elements.batteryStatusBadge.className = "badge";
                elements.batteryStatusBadge.textContent = "Solar Inactiva";
            }
        }

        // Simulación de Jitter / Ruido de GPS para realismo
        if (elements.gpsCoords) {
            // Posición base de San Salvador
            const baseLat = 13.69294;
            const baseLon = -89.21819;
            const jitterLat = (Math.random() - 0.5) * 0.00008;
            const jitterLon = (Math.random() - 0.5) * 0.00008;
            const currentLat = baseLat + jitterLat;
            const currentLon = baseLon + jitterLon;
            
            elements.gpsCoords.textContent = `${Math.abs(currentLat).toFixed(5)}° N, ${Math.abs(currentLon).toFixed(5)}° W`;
        }

        // Día actual de la semana en español
        if (elements.currentDay) {
            const now = new Date();
            const daysOfWeek = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
            const dayName = daysOfWeek[now.getDay()];
            const dayNum = now.getDate().toString().padStart(2, '0');
            const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
            const monthName = months[now.getMonth()];
            
            elements.currentDay.textContent = `${dayName}, ${dayNum} de ${monthName}`;
        }
    }

    // === EFECTO DE PARTÍCULAS E IMPUREZAS EN EL VISUALIZADOR DE TURBIDEZ ===
    function updateTurbidityVisualizer(turbidity) {
        // Cambiar el color de fondo: desde azul limpio hasta marrón pantano
        // clean cyan: rgba(0, 162, 255, 0.1) -> turbid brown: rgba(130, 95, 45, 0.7)
        const alpha = Math.min(0.7, 0.1 + (turbidity / 20) * 0.6);
        const r = Math.round(0 + (turbidity / 20) * 130);
        const g = Math.round(162 - (turbidity / 20) * 67);
        const b = Math.round(255 - (turbidity / 20) * 210);
        
        elements.turbVisualizer.querySelector('.water-turb-layer').style.background = 
            `linear-gradient(180deg, rgba(${r}, ${g}, ${b}, ${alpha * 0.4}) 0%, rgba(${r * 0.8}, ${g * 0.8}, ${b * 0.8}, ${alpha}) 100%)`;

        // Generar partículas suspendidas en función de la turbidez
        const currentCount = elements.turbParticles.children.length;
        const targetCount = Math.min(60, Math.round(turbidity * 3));

        if (currentCount < targetCount) {
            // Añadir partículas
            const diff = targetCount - currentCount;
            for (let i = 0; i < diff; i++) {
                const p = document.createElement("div");
                p.className = "turbidity-particle";
                p.style.left = `${Math.random() * 100}%`;
                p.style.bottom = `${Math.random() * 20}%`;
                p.style.width = `${Math.random() * 4 + 1.5}px`;
                p.style.height = p.style.width;
                p.style.animationDuration = `${Math.random() * 5 + 3}s`;
                p.style.animationDelay = `${Math.random() * 4}s`;
                elements.turbParticles.appendChild(p);
            }
        } else if (currentCount > targetCount) {
            // Eliminar partículas excedentes
            const diff = currentCount - targetCount;
            for (let i = 0; i < diff; i++) {
                if (elements.turbParticles.firstChild) {
                    elements.turbParticles.removeChild(elements.turbParticles.firstChild);
                }
            }
        }
    }

    // === MONITOREO DE ALARMAS Y CONEXIÓN DE SEGURIDAD ===
    function checkSystemAlarms() {
        let isDanger = false;
        let reasons = [];

        // Evaluar condiciones límite
        if (WaterSystem.ph < 5.5) {
            isDanger = true;
            reasons.push(`pH ácido peligroso (${WaterSystem.ph.toFixed(2)})`);
        } else if (WaterSystem.ph > 9.0) {
            isDanger = true;
            reasons.push(`pH alcalino peligroso (${WaterSystem.ph.toFixed(2)})`);
        }

        if (WaterSystem.turbidity > 6.0) {
            isDanger = true;
            reasons.push(`Turbidez crítica (${WaterSystem.turbidity.toFixed(1)} NTU)`);
        }

        if (WaterSystem.feedLevel > 92) {
            isDanger = true;
            reasons.push(`Desborde en Tanque Superior (${WaterSystem.feedLevel.toFixed(1)}%)`);
        } else if (WaterSystem.feedLevel < 12) {
            isDanger = true;
            reasons.push(`Alimentación críticamente baja (${WaterSystem.feedLevel.toFixed(1)}%)`);
        }

        if (WaterSystem.level > 92) {
            isDanger = true;
            reasons.push(`Riesgo desborde Tanque Interno (${WaterSystem.level.toFixed(1)}%)`);
        } else if (WaterSystem.level < 12) {
            isDanger = true;
            reasons.push(`Almacenamiento críticamente bajo (${WaterSystem.level.toFixed(1)}%)`);
        }

        // Gestión de la alarma
        if (isDanger) {
            systemAlarmActive = true;
            waterWasDangerouslyBad = true; // Recordar que estuvo mal para lanzar confeti al sanar
            ticksOptimal = 0;

            const reasonStr = reasons.join(", ");
            if (alarmReason !== reasonStr) {
                alarmReason = reasonStr;
                logToConsole(`⚠️ ¡ALARMA ACTIVA!: ${alarmReason}`, "alert");
            }

            // Cambiar indicador de pulso en cabecera
            elements.systemPulse.className = "status-dot red-pulse";
            elements.systemStatusText.textContent = "ESTADO DE EMERGENCIA";
            elements.systemStatusText.style.color = "var(--accent-red)";

            // Mostrar Overlay si no está silenciado
            if (!alarmMuted) {
                elements.criticalAlarmOverlay.style.display = "flex";
                elements.alarmDetails.textContent = `Los sensores reportan contingencias no resueltas: ${alarmReason}. La automatización está actuando.`;
            }
        } else {
            // El agua está óptima
            systemAlarmActive = false;
            alarmReason = "";

            elements.systemPulse.className = "status-dot green-pulse";
            elements.systemStatusText.textContent = "SISTEMA OPERATIVO";
            elements.systemStatusText.style.color = "var(--accent-emerald)";
            elements.criticalAlarmOverlay.style.display = "none";

            // Lanzar confeti si el agua se curó exitosamente y se mantuvo óptima por 4 segundos
            if (waterWasDangerouslyBad) {
                ticksOptimal++;
                if (ticksOptimal >= 20) { // 20 ticks * 200ms = 4 segundos de estabilidad
                    waterWasDangerouslyBad = false;
                    ticksOptimal = 0;
                    triggerSuccessConfetti();
                    logToConsole("🎉 EXCELENTE: ¡Calidad de agua y parámetros hidráulicos 100% restablecidos!", "success");
                }
            }
        }
    }

    // === EFECTO CONFETI ===
    function triggerSuccessConfetti() {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#00f0ff', '#00e676', '#a855f7']
        });
    }

    // === CONTROLADOR DE BITÁCORA EN TERMINAL ===
    function logToConsole(message, type = 'info') {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const logEntry = document.createElement("div");
        logEntry.className = "log-entry";
        
        let typeClass = "";
        let prefix = "● ";
        if (type === 'success') { typeClass = "log-success"; prefix = "✔ "; }
        else if (type === 'warning') { typeClass = "log-warning"; prefix = "▲ "; }
        else if (type === 'alert') { typeClass = "log-alert"; prefix = "✘ "; }
        else if (type === 'info') { typeClass = "log-info"; prefix = "ℹ "; }

        logEntry.innerHTML = `<span class="log-time">[${time}]</span><span class="${typeClass}">${prefix}${message}</span>`;
        elements.systemLogs.appendChild(logEntry);

        // Auto scroll al final de la bitácora
        elements.systemLogs.scrollTop = elements.systemLogs.scrollHeight;
    }

    // === ENLACE DE EVENTOS DE CONTROLES (EVENT LISTENERS) ===

    // Modo automático / Bucle cerrado
    elements.toggleAutoMode.addEventListener("change", (e) => {
        WaterSystem.autoMode = e.target.checked;
        logToConsole(`Control Automático ${WaterSystem.autoMode ? 'ACTIVADO' : 'DESACTIVADO (Manual)'}`, WaterSystem.autoMode ? 'success' : 'warning');
    });

    // Control Válvula de Entrada (Inlet Slider)
    elements.sliderInlet.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (WaterSystem.autoMode) {
            // Si está en automático, desactivarlo temporalmente al interactuar el usuario
            WaterSystem.autoMode = false;
            elements.toggleAutoMode.checked = false;
            logToConsole("Intervención manual en Válvula de Entrada detectada. Desactivando Control Automático.", "warning");
        }
        WaterSystem.inletFlow = val;
    });

    // Control Válvula de Salida (Outlet Slider)
    if (elements.sliderOutlet) {
        elements.sliderOutlet.addEventListener("input", (e) => {
            const val = parseFloat(e.target.value);
            if (WaterSystem.autoMode) {
                WaterSystem.autoMode = false;
                elements.toggleAutoMode.checked = false;
                logToConsole("Intervención manual en Válvula de Salida detectada. Desactivando Control Automático.", "warning");
            }
            WaterSystem.outletFlow = val;
        });
    }

    // Sintonización de Parámetros PID
    elements.btnTogglePidDetails.addEventListener("click", () => {
        const isHidden = elements.pidSettingsPanel.style.display === "none";
        elements.pidSettingsPanel.style.display = isHidden ? "block" : "none";
    });

    elements.pidLevelKp.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.feedLevelPID.kp = val;
    });
    elements.pidLevelKi.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.feedLevelPID.ki = val;
    });
    elements.pidLevelKd.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.feedLevelPID.kd = val;
    });

    elements.pidPhKp.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.phPID.kp = val;
    });
    elements.pidPhKi.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.phPID.ki = val;
    });
    elements.pidPhKd.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) WaterSystem.phPID.kd = val;
    });

    // Filtros Activos Manuales (Botones)
    elements.btnFilterPre.addEventListener("click", () => {
        togglePreFilters();
    });

    elements.btnFilterRO.addEventListener("click", () => {
        toggleROFilter();
    });

    elements.btnFilterUV.addEventListener("click", () => {
        toggleUVFilter();
    });

    // Clics interactivos en elementos del SVG
    elements.svgFilterSediment.addEventListener("click", togglePreFilters);
    elements.svgFilterCarbonBlock.addEventListener("click", togglePreFilters);
    elements.svgFilterGac.addEventListener("click", togglePreFilters);
    elements.svgFilterDi.addEventListener("click", togglePreFilters);
    
    elements.svgRoMembrane.addEventListener("click", toggleROFilter);
    elements.svgUvSterilizer.addEventListener("click", toggleUVFilter);

    function togglePreFilters() {
        if (WaterSystem.autoMode) {
            WaterSystem.autoMode = false;
            elements.toggleAutoMode.checked = false;
            logToConsole("Intervención manual en pre-filtros. Desactivando Control Automático.", "warning");
        }
        WaterSystem.filterPreActive = !WaterSystem.filterPreActive;
        logToConsole(`Pre-filtros de Cartucho (Sedimento/Carbón) ${WaterSystem.filterPreActive ? 'ACTIVADOS' : 'DESACTIVADOS'} manualmente.`, "info");
    }

    function toggleROFilter() {
        if (WaterSystem.autoMode) {
            WaterSystem.autoMode = false;
            elements.toggleAutoMode.checked = false;
            logToConsole("Intervención manual en membrana RO. Desactivando Control Automático.", "warning");
        }
        WaterSystem.filterROActive = !WaterSystem.filterROActive;
        logToConsole(`Membrana de Ósmosis Inversa (RO) ${WaterSystem.filterROActive ? 'ACTIVADA' : 'DESACTIVADA'} manualmente.`, "info");
    }

    function toggleUVFilter() {
        if (WaterSystem.autoMode) {
            WaterSystem.autoMode = false;
            elements.toggleAutoMode.checked = false;
            logToConsole("Intervención manual en desinfección UV. Desactivando Control Automático.", "warning");
        }
        WaterSystem.filterUVActive = !WaterSystem.filterUVActive;
        logToConsole(`Esterilizador Ultravioleta (UV) ${WaterSystem.filterUVActive ? 'ENCENDIDO' : 'APAGADO'} manualmente.`, "info");
    }

    // Contingencias (Simulaciones Rápidas)
    elements.simHeavyRain.addEventListener("click", () => {
        WaterSystem.triggerContingency('heavy-rain');
        logToConsole("🌧️ ALERTA CLIMÁTICA: Lluvia Torrencial activa sobre el embalse. Sólidos y nivel en aumento.", "warning");
    });

    elements.simChemicalAcid.addEventListener("click", () => {
        WaterSystem.triggerContingency('chemical-acid');
        logToConsole("☣️ ALERTA CRÍTICA: Filtración de componente ácido (pH 2.0) en tuberías de entrada.", "alert");
    });

    elements.simChemicalAlkaline.addEventListener("click", () => {
        WaterSystem.triggerContingency('chemical-alkaline');
        logToConsole("☣️ ALERTA CRÍTICA: Filtración de compuesto alcalino (pH 12.0) en tuberías de entrada.", "alert");
    });

    elements.simLeak.addEventListener("click", () => {
        WaterSystem.triggerContingency('leak');
        logToConsole("⚠️ FALLO ESTRUCTURAL: Fuga física masiva detectada en la válvula de salida.", "alert");
    });

    elements.simReset.addEventListener("click", () => {
        WaterSystem.triggerContingency('reset');
        logToConsole("🔄 Inicializando reinicio de contingencias. Estabilizando sensores a óptimos de fábrica.", "success");
        // Asegurar que la UI refleje el modo automático activo
        elements.toggleAutoMode.checked = true;
        // Restablecer inputs en UI
        elements.pidLevelKp.value = WaterSystem.feedLevelPID.kp;
        elements.pidLevelKi.value = WaterSystem.feedLevelPID.ki;
        elements.pidLevelKd.value = WaterSystem.feedLevelPID.kd;
        elements.pidPhKp.value = WaterSystem.phPID.kp;
        elements.pidPhKi.value = WaterSystem.phPID.ki;
        elements.pidPhKd.value = WaterSystem.phPID.kd;
    });

    // Mute de alarma en Overlay
    elements.btnMuteAlarm.addEventListener("click", () => {
        alarmMuted = true;
        elements.criticalAlarmOverlay.style.display = "none";
        logToConsole("Alerta visual silenciada por el operador. El sistema sigue en emergencia.", "warning");
    });

    elements.btnOverrideSystem.addEventListener("click", () => {
        alarmMuted = true;
        WaterSystem.autoMode = false;
        elements.toggleAutoMode.checked = false;
        elements.criticalAlarmOverlay.style.display = "none";
        logToConsole("Sobrescribiendo control automático. Iniciando control de mitigación manual.", "warning");
    });

    // Pestañas de gráficos
    elements.chartTabs.forEach(tab => {
        tab.addEventListener("click", (e) => {
            const chartType = e.target.getAttribute("data-chart");
            handleChartTabChange(chartType, e.target);
        });
    });

    // Exportación a CSV de Reportes
    elements.btnExportCsv.addEventListener("click", () => {
        const csvContent = WaterSystem.getCSVData();
        if (!csvContent) {
            logToConsole("Error al exportar. No hay suficientes registros en el búfer.", "alert");
            return;
        }

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Reporte_Calidad_Agua_${new Date().toISOString().substring(0,10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        logToConsole("📥 Reporte analítico CSV descargado con éxito.", "success");
    });
});

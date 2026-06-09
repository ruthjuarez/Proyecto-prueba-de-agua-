/**
 * ==========================================================================
 * SISTEMA DE GRÁFICOS EN TIEMPO REAL - HYDROGUARD
 * Configuración dinámica de Chart.js optimizada para modo oscuro premium
 * ==========================================================================
 */

let systemChart = null;
const MAX_CHART_POINTS = 30; // Mostrar los últimos 30 segundos de datos

// Estructuras de colas de datos para gráficos
const chartData = {
    labels: [],
    ph: [],
    turbidity: [],
    level: [],
};

// Inicializar buffers con datos estáticos simulados iniciales para que el gráfico no empiece vacío
const initChartBuffers = () => {
    const time = new Date();
    for (let i = MAX_CHART_POINTS; i > 0; i--) {
        const pastTime = new Date(time.getTime() - i * 1000);
        const timeStr = pastTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        chartData.labels.push(timeStr);
        chartData.ph.push(7.2 + (Math.random() - 0.5) * 0.05);
        chartData.turbidity.push(0.8 + (Math.random() - 0.5) * 0.05);
        chartData.level.push(75.0);
    }
};

// Configuración general del tema oscuro para Chart.js
const chartTheme = {
    gridColor: 'rgba(255, 255, 255, 0.04)',
    tickColor: '#8da2bb',
    fontFamily: "'Inter', sans-serif",
};

// Crear y configurar el gráfico
const initializeChart = (currentTab = 'ph') => {
    const ctx = document.getElementById('historicalChart').getContext('2d');
    
    // Si ya existe, destruirlo para evitar superposición
    if (systemChart) {
        systemChart.destroy();
    }

    initChartBuffers();

    const config = getChartConfig(currentTab);
    systemChart = new Chart(ctx, config);
};

// Generar configuración según la pestaña activa
const getChartConfig = (tab) => {
    let datasetLabel = '';
    let datasetData = [];
    let borderColor = '';
    let backgroundColor = '';
    let yMin = 0;
    let yMax = 100;
    let optimalRange = null; // Límites sombreados opcionales

    // Paletas según la pestaña
    if (tab === 'ph') {
        datasetLabel = 'Nivel de pH';
        datasetData = chartData.ph;
        borderColor = '#00f0ff'; // Cian neón
        backgroundColor = 'rgba(0, 240, 255, 0.08)';
        yMin = 4;
        yMax = 10;
        optimalRange = { min: 6.8, max: 7.5, color: 'rgba(0, 230, 118, 0.05)' };
    } else if (tab === 'turbidity') {
        datasetLabel = 'Turbidez (NTU)';
        datasetData = chartData.turbidity;
        borderColor = '#00e676'; // Verde neón
        backgroundColor = 'rgba(0, 230, 118, 0.08)';
        yMin = 0;
        yMax = 20;
        optimalRange = { min: 0, max: 4.0, color: 'rgba(0, 240, 255, 0.04)' };
    } else { // level
        datasetLabel = 'Nivel de Agua (%)';
        datasetData = chartData.level;
        borderColor = '#a855f7'; // Púrpura neón
        backgroundColor = 'rgba(168, 85, 247, 0.08)';
        yMin = 0;
        yMax = 100;
        optimalRange = { min: 15.0, max: 90.0, color: 'rgba(255, 255, 255, 0.02)' };
    }

    return {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: datasetLabel,
                data: datasetData,
                borderColor: borderColor,
                backgroundColor: backgroundColor,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4,
                pointBackgroundColor: borderColor,
                pointBorderColor: '#fff',
                fill: true,
                tension: 0.35, // Curvatura suave
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 0 // Apagar animación por defecto para actualizaciones en tiempo real ultrarrápidas
            },
            plugins: {
                legend: {
                    display: false, // Ocultar leyenda ordinaria para mejor diseño
                },
                tooltip: {
                    enabled: true,
                    mode: 'index',
                    intersect: false,
                    backgroundColor: '#0a0f1d',
                    titleColor: '#fff',
                    bodyColor: '#a4cdff',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    titleFont: { family: chartTheme.fontFamily, weight: '600' },
                    bodyFont: { family: chartTheme.fontFamily },
                }
            },
            scales: {
                x: {
                    grid: {
                        color: chartTheme.gridColor,
                        borderColor: 'transparent'
                    },
                    ticks: {
                        color: chartTheme.tickColor,
                        font: { family: chartTheme.fontFamily, size: 9 },
                        maxTicksLimit: 6,
                        maxRotation: 0,
                    }
                },
                y: {
                    min: yMin,
                    max: yMax,
                    grid: {
                        color: chartTheme.gridColor,
                        borderColor: 'transparent'
                    },
                    ticks: {
                        color: chartTheme.tickColor,
                        font: { family: chartTheme.fontFamily, size: 9 }
                    }
                }
            }
        }
    };
};

// Actualizar los datos de los gráficos con una nueva muestra
const updateChartData = (ph, turbidity, level) => {
    if (!systemChart) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    // Agregar nuevo dato a las colas
    chartData.labels.push(timeStr);
    chartData.ph.push(ph);
    chartData.turbidity.push(turbidity);
    chartData.level.push(level);

    // Remover dato antiguo para mantener la ventana deslizable
    if (chartData.labels.length > MAX_CHART_POINTS) {
        chartData.labels.shift();
        chartData.ph.shift();
        chartData.turbidity.shift();
        chartData.level.shift();
    }

    // Actualizar dataset del gráfico activo
    const activeTab = document.querySelector('.chart-tab.active').getAttribute('data-chart');
    if (activeTab === 'ph') {
        systemChart.data.datasets[0].data = chartData.ph;
    } else if (activeTab === 'turbidity') {
        systemChart.data.datasets[0].data = chartData.turbidity;
    } else {
        systemChart.data.datasets[0].data = chartData.level;
    }

    systemChart.data.labels = chartData.labels;
    systemChart.update('none'); // Update sin animación para rendimiento IoT fluido
};

// Cambiar la pestaña activa del gráfico
const handleChartTabChange = (tabName, clickedButton) => {
    // Quitar clase activa
    document.querySelectorAll('.chart-tab').forEach(btn => btn.classList.remove('active'));
    // Asignar clase activa
    clickedButton.classList.add('active');
    
    // Reiniciar gráfico con la pestaña seleccionada
    initializeChart(tabName);
};

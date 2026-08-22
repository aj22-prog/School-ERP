// School ERP - Dashboard Chart.js Visual Analytics

document.addEventListener("DOMContentLoaded", () => {
  initDashboardCharts();
});

let gradeChartInstance = null;
let feesChartInstance = null;

function initDashboardCharts() {
  const gradeCanvas = document.getElementById("gradeDistributionChart");
  const feesCanvas = document.getElementById("feesDistributionChart");

  if (!gradeCanvas && !feesCanvas) return;

  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)";
  const textColor = isDark ? "#94a3b8" : "#64748b";

  // 1. Grade Distribution Bar Chart
  if (gradeCanvas && window.dashboardStats) {
    const grades = [];
    const counts = [];

    for (let i = 1; i <= 12; i++) {
      grades.push(`Grade ${i}`);
      counts.push(window.dashboardStats.gradeDistribution?.[i] || 0);
    }

    const ctx = gradeCanvas.getContext("2d");
    
    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, "rgba(79, 70, 229, 0.85)");
    gradient.addColorStop(1, "rgba(14, 165, 233, 0.25)");

    gradeChartInstance = new Chart(gradeCanvas, {
      type: "bar",
      data: {
        labels: grades,
        datasets: [
          {
            label: "Students",
            data: counts,
            backgroundColor: gradient,
            borderColor: "#4f46e5",
            borderWidth: 1.5,
            borderRadius: 6,
            barThickness: 24,
            maxBarThickness: 32
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: isDark ? "#1e293b" : "#ffffff",
            titleColor: isDark ? "#ffffff" : "#0f172a",
            bodyColor: isDark ? "#cbd5e1" : "#334155",
            borderColor: isDark ? "#334155" : "#e2e8f0",
            borderWidth: 1,
            padding: 12,
            boxPadding: 6,
            usePointStyle: true,
            callbacks: {
              label: (context) => ` ${context.raw} Enrolled Students`
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: textColor,
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 11
              }
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: textColor,
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 11
              }
            },
            grid: {
              color: gridColor
            }
          }
        }
      }
    });
  }

  // 2. Fees Status Donut Chart
  if (feesCanvas && window.dashboardStats) {
    const feesStats = window.dashboardStats.feesStats || { paid: 0, pending: 0, overdue: 0 };
    
    feesChartInstance = new Chart(feesCanvas, {
      type: "doughnut",
      data: {
        labels: ["Paid", "Pending", "Overdue"],
        datasets: [
          {
            data: [feesStats.paid, feesStats.pending, feesStats.overdue],
            backgroundColor: [
              "#10b981", // Emerald
              "#f59e0b", // Amber
              "#ef4444"  // Rose
            ],
            borderColor: isDark ? "#131b2e" : "#ffffff",
            borderWidth: 3,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "74%",
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: isDark ? "#1e293b" : "#ffffff",
            titleColor: isDark ? "#ffffff" : "#0f172a",
            bodyColor: isDark ? "#cbd5e1" : "#334155",
            borderColor: isDark ? "#334155" : "#e2e8f0",
            borderWidth: 1,
            padding: 12
          }
        }
      }
    });
  }
}

// Listen for theme changes and update chart colors dynamically
window.addEventListener("themeChanged", (e) => {
  const isDark = e.detail.theme === "dark";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)";
  const textColor = isDark ? "#94a3b8" : "#64748b";

  if (gradeChartInstance) {
    gradeChartInstance.options.scales.x.ticks.color = textColor;
    gradeChartInstance.options.scales.y.ticks.color = textColor;
    gradeChartInstance.options.scales.y.grid.color = gridColor;
    gradeChartInstance.update();
  }

  if (feesChartInstance) {
    feesChartInstance.data.datasets[0].borderColor = isDark ? "#131b2e" : "#ffffff";
    feesChartInstance.update();
  }
});

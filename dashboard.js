let rawData = []
const charts = {}
let filteredData = []

const Papa = window.Papa
const html2canvas = window.html2canvas

function parseNumber(str) {
  if (!str || str === "-") return 0
  return Number.parseInt(str.toString().replace(/,/g, ""), 10)
}

function formatNumber(num) {
  return num.toLocaleString()
}

function formatCurrency(num) {
  return "₱" + (num / 1e9).toFixed(2) + "B"
}

function initializeTheme() {
  const savedTheme = localStorage.getItem("theme") || "light"
  document.documentElement.setAttribute("data-theme", savedTheme)
  updateThemeIcons(savedTheme)
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme")
  const newTheme = currentTheme === "dark" ? "light" : "dark"
  document.documentElement.setAttribute("data-theme", newTheme)
  localStorage.setItem("theme", newTheme)
  updateThemeIcons(newTheme)
  setTimeout(() => updateDashboard(), 100)
}

function updateThemeIcons(theme) {
  const sunIcon = document.getElementById("sunIcon")
  const moonIcon = document.getElementById("moonIcon")

  if (theme === "dark") {
    sunIcon.style.display = "none"
    moonIcon.style.display = "block"
  } else {
    sunIcon.style.display = "block"
    moonIcon.style.display = "none"
  }
}

function downloadFilteredCSV() {
  if (filteredData.length === 0) {
    alert("No data to download. Please adjust your filters.")
    return
  }

  const csv = Papa.unparse(filteredData)
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `philhealth_filtered_data_${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function printDashboard() {
  window.print()
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch((err) => {
      console.error("Error attempting to enable fullscreen:", err)
    })
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen()
    }
  }
}

function exportChartAsImage(chartId) {
  const canvas = document.getElementById(chartId)
  const container = canvas.closest(".chart-container")

  html2canvas(container, {
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--bg-card").trim(),
    scale: 2,
  }).then((canvas) => {
    const link = document.createElement("a")
    link.download = `${chartId}_${new Date().toISOString().split("T")[0]}.png`
    link.href = canvas.toDataURL()
    link.click()
  })
}

async function loadData() {
  try {
    const response = await fetch("philhealth_claims_data.csv")
    const csvText = await response.text()

    Papa.parse(csvText, {
      header: true,
      complete: (results) => {
        rawData = results.data.filter((row) => row.Category && row.Year)
        initializeDashboard()
      },
    })
  } catch (error) {
    console.error("Error loading CSV:", error)
  }
}

function hideLoadingScreen() {
  const loadingScreen = document.getElementById("loadingScreen")
  const dashboardMain = document.getElementById("dashboardMain")

  setTimeout(() => {
    loadingScreen.style.opacity = "0"
    setTimeout(() => {
      loadingScreen.style.display = "none"
      dashboardMain.style.display = "block"
    }, 500)
  }, 1500)
}

function setupYearFilter() {
  const yearCards = document.querySelectorAll('.year-card input[type="checkbox"]')
  const presetBtns = document.querySelectorAll(".preset-btn")
  const resetBtn = document.getElementById("resetFilters")

  yearCards.forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      updateSelectedYearsDisplay()
      updateDashboard()
    })
  })

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.getAttribute("data-preset")
      applyPreset(preset)

      presetBtns.forEach((b) => b.classList.remove("active"))
      btn.classList.add("active")
    })
  })

  resetBtn.addEventListener("click", () => {
    resetFilters()
  })

  resetFilters()
}

function applyPreset(preset) {
  const yearCards = document.querySelectorAll('.year-card input[type="checkbox"]')

  yearCards.forEach((checkbox) => {
    checkbox.checked = false
  })

  switch (preset) {
    case "all":
      yearCards.forEach((checkbox) => {
        checkbox.checked = true
      })
      break
    case "recent":
      yearCards.forEach((checkbox) => {
        if (checkbox.value === "2024" || checkbox.value === "2025") {
          checkbox.checked = true
        }
      })
      break
    case "latest":
      yearCards.forEach((checkbox) => {
        if (checkbox.value === "2025") {
          checkbox.checked = true
        }
      })
      break
    case "compare":
      yearCards.forEach((checkbox) => {
        if (checkbox.value === "2021" || checkbox.value === "2025") {
          checkbox.checked = true
        }
      })
      break
  }

  updateSelectedYearsDisplay()
  updateDashboard()
}

function updateSelectedYearsDisplay() {
  const yearCards = document.querySelectorAll('.year-card input[type="checkbox"]')
  const selectedYearsText = document.getElementById("selectedYearsText")

  const selected = []
  yearCards.forEach((checkbox) => {
    if (checkbox.checked) {
      selected.push(checkbox.value)
    }
  })

  if (selected.length === 0) {
    selectedYearsText.textContent = "No years selected"
  } else if (selected.length === 5) {
    selectedYearsText.textContent = "All years selected"
  } else if (selected.length === 1) {
    selectedYearsText.textContent = `Year ${selected[0]} selected`
  } else {
    selectedYearsText.textContent = `${selected.length} years selected (${selected.join(", ")})`
  }
}

function updateYearCounts() {
  const years = ["2021", "2022", "2023", "2024", "2025"]

  years.forEach((year) => {
    const yearData = rawData.filter((row) => row.Year === year)
    const totalClaims = yearData.reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)
    const countElement = document.getElementById(`year-${year}-count`)

    if (countElement) {
      if (totalClaims > 0) {
        countElement.textContent = `${formatNumber(totalClaims)} claims`
      } else {
        countElement.textContent = "No data"
      }
    }
  })
}

function getSelectedYears() {
  const yearCards = document.querySelectorAll('.year-card input[type="checkbox"]')
  const selected = []

  yearCards.forEach((checkbox) => {
    if (checkbox.checked) {
      selected.push(checkbox.value)
    }
  })

  return selected.length > 0 ? selected : ["2021", "2022", "2023", "2024", "2025"]
}

function updateStats(data) {
  const tatData = data.filter((row) => row.Category === "Operational")
  if (tatData.length > 0) {
    const avgTAT =
      tatData.reduce((sum, row) => {
        const days = Number.parseInt(row["Amount (Php)"].replace(" Days", ""))
        return sum + (isNaN(days) ? 0 : days)
      }, 0) / tatData.length
    document.getElementById("avgTAT").textContent = avgTAT.toFixed(1)
  }

  const totalClaims = data.reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)
  document.getElementById("totalClaims").textContent = formatNumber(totalClaims)

  const totalAmount = data.reduce((sum, row) => sum + parseNumber(row["Amount (Php)"]), 0)
  document.getElementById("totalAmount").textContent = formatCurrency(totalAmount)
}

function createTATLineChart(data) {
  const tatData = data.filter((row) => row.Category === "Operational")
  const years = [...new Set(tatData.map((row) => row.Year))].sort()
  const values = years.map((year) => {
    const row = tatData.find((r) => r.Year === year)
    return row ? Number.parseInt(row["Amount (Php)"].replace(" Days", "")) : 0
  })

  const ctx = document.getElementById("tatLineChart")

  if (charts.tatLine) {
    charts.tatLine.destroy()
  }

  charts.tatLine = new window.Chart(ctx, {
    type: "line",
    data: {
      labels: years,
      datasets: [
        {
          label: "Average TAT (Days)",
          data: values,
          borderColor: "#228B22",
          backgroundColor: "rgba(34, 139, 34, 0.1)",
          tension: 0.4,
          fill: true,
          pointRadius: 6,
          pointHoverRadius: 8,
          pointBackgroundColor: "#C1FF00",
          pointBorderColor: "#228B22",
          pointBorderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: "top",
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Days",
          },
        },
      },
    },
  })
}

function createDiseaseBarChart(data) {
  const diseaseData = data.filter((row) => row.Category === "Top Cases")
  const diseases = [...new Set(diseaseData.map((row) => row["Metric / Sub-Category"]))]
  const values = diseases.map((disease) => {
    return diseaseData
      .filter((row) => row["Metric / Sub-Category"] === disease)
      .reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)
  })

  const ctx = document.getElementById("diseaseBarChart")

  if (charts.diseaseBar) {
    charts.diseaseBar.destroy()
  }

  charts.diseaseBar = new window.Chart(ctx, {
    type: "bar",
    data: {
      labels: diseases,
      datasets: [
        {
          label: "Total Claims",
          data: values,
          backgroundColor: "rgba(34, 139, 34, 0.8)",
          borderColor: "#228B22",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Number of Claims",
          },
        },
      },
    },
  })
}

function createGenderPieChart(data) {
  const genderData = data.filter(
    (row) => row.Category === "Demographics" && row["Metric / Sub-Category"].startsWith("Sex:"),
  )

  const female = genderData
    .filter((row) => row["Metric / Sub-Category"].includes("Female"))
    .reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)

  const male = genderData
    .filter((row) => row["Metric / Sub-Category"].includes("Male"))
    .reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)

  const ctx = document.getElementById("genderPieChart")

  if (charts.genderPie) {
    charts.genderPie.destroy()
  }

  charts.genderPie = new window.Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Female", "Male"],
      datasets: [
        {
          data: [female, male],
          backgroundColor: ["rgba(173, 255, 47, 0.9)", "rgba(34, 139, 34, 0.9)"],
          borderColor: ["#ADFF2F", "#228B22"],
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  })
}

function createAgeBarChart(data) {
  const ageData = data.filter((row) => row.Category === "Age Group")
  const ageGroups = [
    "Under 1",
    "1 - 4",
    "5 - 9",
    "10 - 14",
    "15 - 19",
    "20 - 24",
    "25 - 29",
    "30 - 34",
    "35 - 39",
    "40 - 44",
    "45 - 49",
    "50 - 54",
    "55 - 59",
    "60 and up",
  ]

  const values = ageGroups.map((group) => {
    return ageData
      .filter((row) => row["Metric / Sub-Category"] === group)
      .reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)
  })

  const ctx = document.getElementById("ageBarChart")

  if (charts.ageBar) {
    charts.ageBar.destroy()
  }

  charts.ageBar = new window.Chart(ctx, {
    type: "bar",
    data: {
      labels: ageGroups,
      datasets: [
        {
          label: "Claims by Age Group",
          data: values,
          backgroundColor: "rgba(154, 205, 50, 0.8)",
          borderColor: "#9ACD32",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Number of Claims",
          },
        },
        x: {
          ticks: {
            maxRotation: 45,
            minRotation: 45,
          },
        },
      },
    },
  })
}

function createFacilityDoughnutChart(data) {
  const facilityData = data.filter((row) => row.Category === "Facility Class")
  const facilities = [...new Set(facilityData.map((row) => row["Metric / Sub-Category"]))]
  const values = facilities.map((facility) => {
    return facilityData
      .filter((row) => row["Metric / Sub-Category"] === facility)
      .reduce((sum, row) => sum + parseNumber(row["Claims Count"]), 0)
  })

  const ctx = document.getElementById("facilityDoughnutChart")

  if (charts.facilityDoughnut) {
    charts.facilityDoughnut.destroy()
  }

  charts.facilityDoughnut = new window.Chart(ctx, {
    type: "doughnut",
    data: {
      labels: facilities,
      datasets: [
        {
          data: values,
          backgroundColor: [
            "rgba(193, 255, 0, 0.9)",
            "rgba(173, 255, 47, 0.9)",
            "rgba(154, 205, 50, 0.9)",
            "rgba(34, 139, 34, 0.9)",
          ],
          borderColor: ["#C1FF00", "#ADFF2F", "#9ACD32", "#228B22"],
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  })
}

function createTopCasesLineChart(data) {
  const topCasesData = data.filter((row) => row.Category === "Top Cases")
  const years = ["2021", "2022", "2023", "2024", "2025"]
  const diseases = [...new Set(topCasesData.map((row) => row["Metric / Sub-Category"]))]

  const colors = [
    { border: "#228B22", bg: "rgba(34, 139, 34, 0.1)" },
    { border: "#C1FF00", bg: "rgba(193, 255, 0, 0.1)" },
    { border: "#ADFF2F", bg: "rgba(173, 255, 47, 0.1)" },
    { border: "#9ACD32", bg: "rgba(154, 205, 50, 0.1)" },
  ]

  const datasets = diseases.map((disease, index) => ({
    label: disease,
    data: years.map((year) => {
      const row = topCasesData.find((r) => r["Metric / Sub-Category"] === disease && r.Year === year)
      return row ? parseNumber(row["Claims Count"]) : 0
    }),
    borderColor: colors[index].border,
    backgroundColor: colors[index].bg,
    tension: 0.4,
    fill: false,
    pointRadius: 5,
    borderWidth: 3,
  }))

  const ctx = document.getElementById("topCasesLineChart")

  if (charts.topCasesLine) {
    charts.topCasesLine.destroy()
  }

  charts.topCasesLine = new window.Chart(ctx, {
    type: "line",
    data: {
      labels: years,
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: "bottom",
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Number of Claims",
          },
        },
      },
    },
  })
}

function updateDashboard() {
  filteredData = filterData()

  updateStats(filteredData)
  createTATLineChart(filteredData)
  createDiseaseBarChart(filteredData)
  createGenderPieChart(filteredData)
  createAgeBarChart(filteredData)
  createFacilityDoughnutChart(filteredData)
  createTopCasesLineChart(filteredData)
}

function resetFilters() {
  const yearCards = document.querySelectorAll('.year-card input[type="checkbox"]')
  const presetBtns = document.querySelectorAll(".preset-btn")

  // Check all year checkboxes
  yearCards.forEach((checkbox) => {
    checkbox.checked = true
  })

  // Remove active class from all preset buttons
  presetBtns.forEach((btn) => btn.classList.remove("active"))

  // Add active class to "All Years" preset button
  const allYearsBtn = document.querySelector('.preset-btn[data-preset="all"]')
  if (allYearsBtn) {
    allYearsBtn.classList.add("active")
  }

  // Update the display and dashboard
  updateSelectedYearsDisplay()
  updateDashboard()
}

function initializeDashboard() {
  initializeTheme()
  setupYearFilter()
  updateYearCounts()
  updateDashboard()
  setupEventListeners()
  hideLoadingScreen()
}

function setupEventListeners() {
  document.getElementById("themeToggle").addEventListener("click", toggleTheme)
  document.getElementById("downloadCSV").addEventListener("click", downloadFilteredCSV)

  document.querySelectorAll(".export-chart-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const chartId = e.currentTarget.getAttribute("data-chart")
      exportChartAsImage(chartId)
    })
  })
}

loadData()

function filterData() {
  const selectedYears = getSelectedYears()

  return rawData.filter((row) => {
    return selectedYears.includes(row.Year)
  })
}

// ================================
// Data & State
// ================================
const state = {
  groupName: "",
  calibrationLevel: "skolenhet",
  subjects: ["Matematik", "Svenska", "Engelska"],
  students: [],
  calibrationMethod: "level",
  weightGrade: 0.7,
  sort: { key: "name", direction: "asc" }
};

const elements = {
  tabs: document.querySelectorAll(".tab-button"),
  panels: document.querySelectorAll(".tab-panel"),
  groupName: document.querySelector("#group-name"),
  calibrationLevel: document.querySelector("#calibration-level"),
  weightSlider: document.querySelector("#weight-slider"),
  weightGrade: document.querySelector("#weight-grade"),
  weightExam: document.querySelector("#weight-exam"),
  methodExplainer: document.querySelector("#method-explainer"),
  subjectInput: document.querySelector("#subject-input"),
  subjectList: document.querySelector("#subject-list"),
  addSubject: document.querySelector("#add-subject"),
  addStudent: document.querySelector("#add-student"),
  clearStudents: document.querySelector("#clear-students"),
  studentTable: document.querySelector("#student-table"),
  resultsTable: document.querySelector("#results-table"),
  exportCsv: document.querySelector("#export-csv"),
  copyTable: document.querySelector("#copy-table"),
  loadExample: document.querySelector("#load-example"),
  histRaw: document.querySelector("#hist-raw"),
  histCalibrated: document.querySelector("#hist-calibrated"),
  scatter: document.querySelector("#scatter"),
  placeholders: document.querySelectorAll(".image-placeholder")
};

// ================================
// Utilities
// ================================
const clamp = (value, min = 1, max = 10) => Math.min(max, Math.max(min, value));

const mean = (values) => {
  const filtered = values.filter((value) => Number.isFinite(value));
  if (!filtered.length) return null;
  const sum = filtered.reduce((acc, value) => acc + value, 0);
  return sum / filtered.length;
};

const toNumber = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatNumber = (value) => (value === null ? "–" : value.toFixed(2));

const downloadFile = (filename, content) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

// ================================
// Rendering
// ================================
const renderSubjectList = () => {
  elements.subjectList.innerHTML = "";
  state.subjects.forEach((subject, index) => {
    const item = document.createElement("li");
    item.className = "subject-item";
    item.innerHTML = `
      <span>${subject}</span>
      <button data-index="${index}">Ta bort</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      state.subjects.splice(index, 1);
      state.students.forEach((student) => {
        delete student.grades[subject];
        delete student.exams[subject];
      });
      renderStudentTable();
      renderResults();
      renderSubjectList();
    });
    elements.subjectList.appendChild(item);
  });
};

const renderStudentTable = () => {
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  headerRow.innerHTML = `<th>Elev</th>`;
  state.subjects.forEach((subject) => {
    headerRow.innerHTML += `<th>${subject}<br /><span class="muted">Betyg</span></th>`;
    headerRow.innerHTML += `<th>${subject}<br /><span class="muted">Prov</span></th>`;
  });
  headerRow.innerHTML += `<th>Ta bort</th>`;
  thead.appendChild(headerRow);

  const tbody = document.createElement("tbody");
  state.students.forEach((student, studentIndex) => {
    const row = document.createElement("tr");
    row.innerHTML = `<td><input type="text" value="${student.name}" data-field="name" data-index="${studentIndex}" /></td>`;

    state.subjects.forEach((subject) => {
      const gradeValue = student.grades[subject] ?? "";
      const examValue = student.exams[subject] ?? "";
      row.innerHTML += `
        <td>
          <input type="number" min="1" max="10" step="1" value="${gradeValue}"
            data-field="grade" data-subject="${subject}" data-index="${studentIndex}" />
        </td>
        <td>
          <input type="number" min="1" max="10" step="1" value="${examValue}"
            data-field="exam" data-subject="${subject}" data-index="${studentIndex}" />
        </td>
      `;
    });

    row.innerHTML += `<td><button data-remove="${studentIndex}">✕</button></td>`;
    tbody.appendChild(row);
  });

  elements.studentTable.innerHTML = "";
  elements.studentTable.appendChild(thead);
  elements.studentTable.appendChild(tbody);

  elements.studentTable.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", handleStudentInput);
    input.addEventListener("keydown", handleTabNavigation);
  });

  elements.studentTable.querySelectorAll("button[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.remove);
      state.students.splice(index, 1);
      renderStudentTable();
      renderResults();
    });
  });
};

const renderResultsTable = (results) => {
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const headers = [
    { key: "name", label: "Elev" },
    { key: "raw", label: "Rått betygsvärde" },
    { key: "exam", label: "Provgenomsnitt" },
    { key: "calibrated", label: "Kalibrerat betygsvärde" },
    { key: "merit", label: "Meritvärde" }
  ];

  headers.forEach((header) => {
    const th = document.createElement("th");
    th.textContent = header.label;
    th.dataset.key = header.key;
    th.addEventListener("click", () => handleSort(header.key));
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);

  const tbody = document.createElement("tbody");
  results.forEach((result) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${result.name}</td>
      <td>${formatNumber(result.raw)}</td>
      <td>${formatNumber(result.exam)}</td>
      <td>${formatNumber(result.calibrated)}</td>
      <td>${formatNumber(result.merit)}</td>
    `;
    tbody.appendChild(row);
  });

  elements.resultsTable.innerHTML = "";
  elements.resultsTable.appendChild(thead);
  elements.resultsTable.appendChild(tbody);
};

const renderCharts = (results) => {
  const rawValues = results.map((r) => r.raw).filter((value) => value !== null);
  const calibratedValues = results
    .map((r) => r.calibrated)
    .filter((value) => value !== null);
  const examValues = results.map((r) => r.exam).filter((value) => value !== null);

  drawHistogram(elements.histRaw, rawValues, examValues, "Rått", "Prov");
  drawHistogram(elements.histCalibrated, calibratedValues, examValues, "Kalibrerat", "Prov");
  drawScatter(elements.scatter, rawValues, examValues);
};

const renderResults = () => {
  const results = calculateResults();
  const sorted = sortResults(results);
  renderResultsTable(sorted);
  renderCharts(sorted);
};

const updateMethodExplainer = () => {
  const text =
    state.calibrationMethod === "level"
      ? "Linjär justering: vi flyttar hela betygsfördelningen upp eller ner så att gruppens medel matchar provens medel."
      : "Percentilmatchning: varje elevs placering i betygsfördelningen matchas mot motsvarande percentil i provfördelningen. Detta justerar både nivå och spridning.";
  elements.methodExplainer.textContent = text;
};

// ================================
// Calculations
// ================================
const calculateResults = () => {
  const rawValues = state.students.map((student) => calculateRaw(student));
  const examValues = state.students.map((student) => calculateExam(student));

  const groupRawMean = mean(rawValues);
  const groupExamMean = mean(examValues);

  const calibratedValues =
    state.calibrationMethod === "level"
      ? calibrateLevel(rawValues, groupRawMean, groupExamMean)
      : calibrateLevelSpread(rawValues, examValues);

  return state.students.map((student, index) => {
    const raw = rawValues[index];
    const exam = examValues[index];
    const calibrated = calibratedValues[index];
    const merit = calculateMerit(calibrated, exam);

    return {
      name: student.name || "(utan namn)",
      raw,
      exam,
      calibrated,
      merit
    };
  });
};

const calculateRaw = (student) => {
  const grades = state.subjects.map((subject) => toNumber(student.grades[subject]));
  return mean(grades);
};

const calculateExam = (student) => {
  const exams = state.subjects.map((subject) => toNumber(student.exams[subject]));
  return mean(exams);
};

const calculateMerit = (calibrated, exam) => {
  if (calibrated === null && exam === null) return null;
  const gradeValue = calibrated ?? 0;
  const examValue = exam ?? 0;
  const merit = state.weightGrade * gradeValue + (1 - state.weightGrade) * examValue;
  return clamp(merit);
};

const calibrateLevel = (rawValues, groupRawMean, groupExamMean) => {
  if (!Number.isFinite(groupRawMean) || !Number.isFinite(groupExamMean)) {
    return rawValues.map((value) => (value === null ? null : clamp(value)));
  }
  const shift = groupExamMean - groupRawMean;
  // TODO: Justera transformen om framtida föreskrifter kräver multiplicativ skala.
  return rawValues.map((value) => (value === null ? null : clamp(value + shift)));
};

const calibrateLevelSpread = (rawValues, examValues) => {
  const validRaw = rawValues.filter((value) => value !== null).sort((a, b) => a - b);
  const validExam = examValues.filter((value) => value !== null).sort((a, b) => a - b);

  if (!validRaw.length || !validExam.length) {
    return rawValues.map((value) => (value === null ? null : clamp(value)));
  }

  return rawValues.map((value) => {
    if (value === null) return null;
    const percentile = getPercentile(validRaw, value);
    const mapped = mapPercentile(validExam, percentile);
    return clamp(mapped);
  });
};

const getPercentile = (sortedValues, value) => {
  if (sortedValues.length === 1) return 0.5;
  const indices = sortedValues
    .map((item, index) => (item === value ? index : null))
    .filter((item) => item !== null);
  if (!indices.length) {
    const insertAt = sortedValues.findIndex((item) => item > value);
    const position = insertAt === -1 ? sortedValues.length - 1 : insertAt;
    return position / (sortedValues.length - 1);
  }
  const minIndex = Math.min(...indices);
  const maxIndex = Math.max(...indices);
  return (minIndex + maxIndex) / 2 / (sortedValues.length - 1);
};

const mapPercentile = (sortedValues, percentile) => {
  if (sortedValues.length === 1) return sortedValues[0];
  const position = percentile * (sortedValues.length - 1);
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  if (lowerIndex === upperIndex) return sortedValues[lowerIndex];
  const lower = sortedValues[lowerIndex];
  const upper = sortedValues[upperIndex];
  const ratio = position - lowerIndex;
  return lower + (upper - lower) * ratio;
};

// ================================
// Sorting & Export
// ================================
const sortResults = (results) => {
  const { key, direction } = state.sort;
  const sorted = [...results].sort((a, b) => {
    const aValue = a[key] ?? -Infinity;
    const bValue = b[key] ?? -Infinity;
    if (typeof aValue === "string") {
      return aValue.localeCompare(bValue);
    }
    return aValue - bValue;
  });
  return direction === "asc" ? sorted : sorted.reverse();
};

const handleSort = (key) => {
  if (state.sort.key === key) {
    state.sort.direction = state.sort.direction === "asc" ? "desc" : "asc";
  } else {
    state.sort.key = key;
    state.sort.direction = "asc";
  }
  renderResults();
};

const exportCsv = () => {
  const results = calculateResults();
  const rows = [
    [
      "Elev",
      "Rått betygsvärde",
      "Provgenomsnitt",
      "Kalibrerat betygsvärde",
      "Meritvärde"
    ]
  ];
  results.forEach((result) => {
    rows.push([
      result.name,
      formatNumber(result.raw),
      formatNumber(result.exam),
      formatNumber(result.calibrated),
      formatNumber(result.merit)
    ]);
  });
  const content = rows.map((row) => row.join("; ")).join("\n");
  downloadFile("betygssimulator.csv", content);
};

const copyTable = async () => {
  const results = calculateResults();
  const rows = [
    [
      "Elev",
      "Rått betygsvärde",
      "Provgenomsnitt",
      "Kalibrerat betygsvärde",
      "Meritvärde"
    ]
  ];
  results.forEach((result) => {
    rows.push([
      result.name,
      formatNumber(result.raw),
      formatNumber(result.exam),
      formatNumber(result.calibrated),
      formatNumber(result.merit)
    ]);
  });
  const content = rows.map((row) => row.join("\t")).join("\n");
  await navigator.clipboard.writeText(content);
  elements.copyTable.textContent = "Kopierat!";
  setTimeout(() => {
    elements.copyTable.textContent = "Kopiera som tabell";
  }, 1500);
};

// ================================
// Charts (Canvas)
// ================================
const drawHistogram = (canvas, primary, secondary, primaryLabel, secondaryLabel) => {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bins = 10;
  const primaryCounts = new Array(bins).fill(0);
  const secondaryCounts = new Array(bins).fill(0);

  const binIndex = (value) => Math.min(bins - 1, Math.max(0, Math.floor(value - 1)));

  primary.forEach((value) => {
    if (value === null) return;
    primaryCounts[binIndex(value)] += 1;
  });

  secondary.forEach((value) => {
    if (value === null) return;
    secondaryCounts[binIndex(value)] += 1;
  });

  const maxCount = Math.max(...primaryCounts, ...secondaryCounts, 1);
  const barWidth = canvas.width / bins;

  primaryCounts.forEach((count, index) => {
    const height = (count / maxCount) * (canvas.height - 40);
    ctx.fillStyle = "rgba(242, 211, 94, 0.6)";
    ctx.fillRect(index * barWidth + 6, canvas.height - height - 24, barWidth - 12, height);
  });

  secondaryCounts.forEach((count, index) => {
    const height = (count / maxCount) * (canvas.height - 40);
    ctx.strokeStyle = "rgba(245, 245, 245, 0.8)";
    ctx.strokeRect(index * barWidth + 6, canvas.height - height - 24, barWidth - 12, height);
  });

  ctx.fillStyle = "rgba(245,245,245,0.9)";
  ctx.font = "12px 'Trebuchet MS'";
  ctx.fillText(primaryLabel, 8, 16);
  ctx.fillText(secondaryLabel, 8, 32);
};

const drawScatter = (canvas, rawValues, examValues) => {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(245,245,245,0.3)";
  ctx.beginPath();
  ctx.moveTo(30, canvas.height - 30);
  ctx.lineTo(canvas.width - 20, canvas.height - 30);
  ctx.moveTo(30, canvas.height - 30);
  ctx.lineTo(30, 20);
  ctx.stroke();

  const points = rawValues
    .map((value, index) => ({ raw: value, exam: examValues[index] }))
    .filter((item) => item.raw !== null && item.exam !== null);

  points.forEach((point) => {
    const x = 30 + ((point.raw - 1) / 9) * (canvas.width - 60);
    const y = canvas.height - 30 - ((point.exam - 1) / 9) * (canvas.height - 60);
    ctx.fillStyle = "rgba(242, 211, 94, 0.7)";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
};

// ================================
// Event Handlers
// ================================
const handleStudentInput = (event) => {
  const input = event.target;
  const index = Number(input.dataset.index);
  const field = input.dataset.field;
  const subject = input.dataset.subject;

  if (field === "name") {
    state.students[index].name = input.value;
    renderResults();
    return;
  }

  const value = toNumber(input.value);
  const isValid = value === null || (value >= 1 && value <= 10);
  input.classList.toggle("input-invalid", !isValid);

  if (!isValid) return;

  if (field === "grade") {
    state.students[index].grades[subject] = value;
  }

  if (field === "exam") {
    state.students[index].exams[subject] = value;
  }

  renderResults();
};

const handleTabNavigation = (event) => {
  if (event.key !== "Tab") return;
  const inputs = Array.from(elements.studentTable.querySelectorAll("input"));
  const index = inputs.indexOf(event.target);
  if (index === -1) return;
  const nextIndex = event.shiftKey ? index - 1 : index + 1;
  if (inputs[nextIndex]) {
    inputs[nextIndex].focus();
    event.preventDefault();
  }
};

const addStudent = (name = "") => {
  state.students.push({ name, grades: {}, exams: {} });
  renderStudentTable();
  renderResults();
};

const handlePlaceholderUpload = (placeholder) => {
  const input = placeholder.querySelector("input");
  input.addEventListener("change", () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      placeholder.classList.add("has-image");
      const img = document.createElement("img");
      img.src = reader.result;
      placeholder.querySelector("img")?.remove();
      placeholder.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
};

// ================================
// Example Data
// ================================
const loadExampleData = () => {
  state.subjects = ["Matematik", "Svenska", "Engelska", "Historia"];
  state.students = [
    createStudent("Amina", [8, 9, 8, 7], [6, 7, 6, 5]),
    createStudent("Björn", [9, 9, 8, 8], [6, 6, 7, 6]),
    createStudent("Chloe", [7, 8, 7, 7], [5, 6, 5, 6]),
    createStudent("Dante", [10, 9, 9, 8], [7, 6, 7, 6]),
    createStudent("Ester", [8, 7, 8, 7], [6, 5, 6, 5]),
    createStudent("Farid", [9, 8, 8, 9], [6, 6, 7, 6]),
    createStudent("Greta", [7, 7, 6, 7], [5, 5, 5, 5]),
    createStudent("Hassan", [8, 9, 8, 9], [6, 7, 6, 6]),
    createStudent("Ida", [9, 8, 9, 8], [6, 6, 6, 5]),
    createStudent("Johan", [10, 9, 9, 9], [7, 7, 6, 6])
  ];

  renderSubjectList();
  renderStudentTable();
  renderResults();
};

const createStudent = (name, grades, exams) => {
  const gradeMap = {};
  const examMap = {};
  state.subjects.forEach((subject, index) => {
    gradeMap[subject] = grades[index] ?? null;
    examMap[subject] = exams[index] ?? null;
  });
  return { name, grades: gradeMap, exams: examMap };
};

// ================================
// Initialization
// ================================
const initTabs = () => {
  elements.tabs.forEach((button) => {
    button.addEventListener("click", () => {
      elements.tabs.forEach((tab) => tab.classList.remove("active"));
      elements.panels.forEach((panel) => panel.classList.remove("active"));
      button.classList.add("active");
      document
        .querySelector(`#tab-${button.dataset.tab}`)
        .classList.add("active");
    });
  });
};

const initFormListeners = () => {
  elements.groupName.addEventListener("input", (event) => {
    state.groupName = event.target.value;
  });

  elements.calibrationLevel.addEventListener("change", (event) => {
    state.calibrationLevel = event.target.value;
  });

  elements.weightSlider.addEventListener("input", (event) => {
    const value = Number(event.target.value);
    state.weightGrade = value / 100;
    elements.weightGrade.textContent = value.toString();
    elements.weightExam.textContent = (100 - value).toString();
    renderResults();
  });

  document.querySelectorAll("input[name='calibration']").forEach((radio) => {
    radio.addEventListener("change", (event) => {
      state.calibrationMethod = event.target.value;
      updateMethodExplainer();
      renderResults();
    });
  });

  elements.addSubject.addEventListener("click", () => {
    const value = elements.subjectInput.value.trim();
    if (!value) return;
    if (!state.subjects.includes(value)) {
      state.subjects.push(value);
      state.students.forEach((student) => {
        student.grades[value] = null;
        student.exams[value] = null;
      });
    }
    elements.subjectInput.value = "";
    renderSubjectList();
    renderStudentTable();
    renderResults();
  });

  elements.addStudent.addEventListener("click", () => addStudent(""));

  elements.clearStudents.addEventListener("click", () => {
    state.students = [];
    renderStudentTable();
    renderResults();
  });

  elements.exportCsv.addEventListener("click", exportCsv);
  elements.copyTable.addEventListener("click", copyTable);
  elements.loadExample.addEventListener("click", loadExampleData);
};

const init = () => {
  initTabs();
  initFormListeners();
  elements.placeholders.forEach(handlePlaceholderUpload);
  updateMethodExplainer();
  renderSubjectList();
  renderStudentTable();
  renderResults();
};

init();

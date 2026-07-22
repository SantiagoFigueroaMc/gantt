// --- LÓGICA DE PROGRAMACIÓN Y CÁLCULO GANTT ---

function parseFecha(stringFecha) {
    if (!stringFecha) return null;
    const partes = stringFecha.trim().split('-');
    if (partes.length !== 3) return null;
    const año = parseInt(partes[0], 10);
    const mes = parseInt(partes[1], 10) - 1;
    const dia = parseInt(partes[2], 10);
    const fecha = new Date(año, mes, dia);
    return isNaN(fecha.getTime()) ? null : fecha;
}

function formatearFecha(fecha) {
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${año}-${mes}-${dia}`;
}

function calcularFechaFin(fechaInicio, diasDuracion) {
    let fecha = new Date(fechaInicio.getTime());
    let diasContados = 0;
    let diasAAgregar = diasDuracion - 1;
    if (diasAAgregar < 0) diasAAgregar = 0;

    while (diasContados < diasAAgregar) {
        fecha.setDate(fecha.getDate() + 1);
        const diaSemana = fecha.getDay();
        if (diaSemana !== 0 && diaSemana !== 6) { // 0 = Domingo, 6 = Sábado
            diasContados++;
        }
    }
    return fecha;
}

function scrollASemana(row) {
    const celdas = row.querySelectorAll("td");
    if (celdas.length < 5) return;

    const fechaInicio = parseFecha(celdas[1].textContent.trim());
    if (!fechaInicio) return;

    const inicioAno = new Date(fechaInicio.getFullYear(), 0, 1);

    const diferenciaDias = Math.floor(
        (fechaInicio - inicioAno) / (1000 * 60 * 60 * 24)
    );

    const semana = Math.floor(diferenciaDias / 7);

    const celdaSemana = celdas[4 + semana];
    if (!celdaSemana) return;

    celdaSemana.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest"
    });
}

function updateTable() {
    const table = document.querySelector("#table-v1");
    if (!table) return;

    const rows = table.querySelectorAll("tbody tr");

    rows.forEach(row => {
        const celdas = row.querySelectorAll("td");
        if (celdas.length < 4) return;

        // Desactivar temporalmente edición en Fin para evitar bucles infinitos
        celdas[3].removeAttribute("contenteditable");

        const fechaInicioTxt = celdas[1].textContent.trim();
        const duracionTxt = celdas[2].textContent.trim();
        let fechaFinTxt = celdas[3].textContent.trim();

        const fInicio = parseFecha(fechaInicioTxt);
        let fFin = parseFecha(fechaFinTxt);
        const duracion = parseInt(duracionTxt, 10);

        // Limpiar estilos previos en las columnas de las semanas
        for (let i = 4; i < celdas.length; i++) {
            celdas[i].innerHTML = "";
            celdas[i].className = "";
        }

        if (!fInicio) {
            celdas[3].setAttribute("contenteditable", "true");
            return;
        }

        // Caso 1: Tiene inicio y duración -> Calcula el fin (sin fin de semana)
        if (!isNaN(duracion) && duracion > 0) {
            fFin = calcularFechaFin(fInicio, duracion);
            const finFormateado = formatearFecha(fFin);
            if (celdas[3].textContent !== finFormateado) {
                celdas[3].textContent = finFormateado;
                saveTable();
            }
        } else {
            fFin = parseFecha(celdas[3].textContent.trim());
        }

        // --- CALENDARIO ANUAL FIJO (52 SEMANAS) ---
        // Definimos el día base como el 1 de Enero del año correspondiente a la fecha de inicio
        const añoProyecto = fInicio.getFullYear();
        const inicioAno = new Date(añoProyecto, 0, 1); // 1 de Enero

        for (let i = 4; i < celdas.length; i++) {
            const numSemana = i - 4; // Semana 0, Semana 1, Semana 2... hasta 51

            // Calculamos los rangos exactos de tiempo de esa semana del año
            const inicioSemana = new Date(inicioAno.getTime() + numSemana * 7 * 24 * 60 * 60 * 1000);
            const finSemana = new Date(inicioSemana.getTime() + 6 * 24 * 60 * 60 * 1000);

            inicioSemana.setHours(0, 0, 0, 0);
            finSemana.setHours(23, 59, 59, 999);

            if (fInicio && !fFin) {
                // Caso 2: Solo tiene fecha de inicio -> Muestra un punto en la semana que caiga
                if (fInicio >= inicioSemana && fInicio <= finSemana) {
                    celdas[i].innerHTML = '<span class="gantt-dot">•</span>';
                }
            } else if (fInicio && fFin) {
                // Caso 3: Tiene inicio y fin -> Muestra barra entre las semanas correspondientes
                const tInicio = new Date(fInicio).setHours(0, 0, 0, 0);
                const tFin = new Date(fFin).setHours(23, 59, 59, 999);

                // Intersección de rangos cronológicos
                if (tInicio <= finSemana && tFin >= inicioSemana) {
                    celdas[i].classList.add("gantt-bar");
                }
            }
        }
        
        row.addEventListener("click", () => scrollASemana(row));

        celdas[3].setAttribute("contenteditable", "true");
    });
}

// --- GESTIÓN DE COLUMNAS Y FILAS ---

function agregarColumna(tabla, textoCabecera = "Nueva Col") {
    if (!tabla) return;

    const cabecera = tabla.querySelector('thead tr') || tabla.rows[0];
    if (cabecera) {
        const nuevaCeldaTh = document.createElement('th');
        nuevaCeldaTh.textContent = textoCabecera;
        nuevaCeldaTh.classList.add("timeline-col");
        cabecera.appendChild(nuevaCeldaTh);
    }

    const filasCuerpo = tabla.querySelectorAll('tbody tr');
    filasCuerpo.forEach(fila => {
        const nuevaCeldaTd = fila.insertCell(-1);
        nuevaCeldaTd.textContent = "";
        nuevaCeldaTd.classList.add("timeline-col");
        nuevaCeldaTd.contentEditable = "true";
    });

    saveTable();
    updateTable();
}

function agregarFila(tabla) {
    if (!tabla) return;

    var thead = tabla.querySelector("thead");
    var tbody = tabla.querySelector("tbody");
    if (!tbody) return;

    var new_row = document.createElement("tr");
    var header_row = thead.querySelector("tr:last-child");
    var header_len = header_row.childElementCount;

    for (var i = 0; i < header_len; i++) {
        var td = document.createElement("td");
        td.contentEditable = "true";
        new_row.appendChild(td);
    }

    tbody.appendChild(new_row);
    saveTable();
    updateTable();
}

function onAddRowClick() {
    var table = document.querySelector("#table-v1");
    agregarFila(table);
}

// --- GESTIÓN DE LOCALSTORAGE ---

function saveTable() {
    const table = document.querySelector("#table-v1");
    if (!table) return;

    const headers = [];
    table.querySelectorAll("thead td, thead th").forEach(cell => {
        headers.push(cell.textContent);
    });

    const rowsData = [];
    table.querySelectorAll("tbody tr").forEach(row => {
        const rowCells = [];
        row.querySelectorAll("td").forEach(cell => {
            rowCells.push(cell.textContent);
        });
        rowsData.push(rowCells);
    });

    const tableState = { headers, rowsData };
    localStorage.setItem("ganttTableState", JSON.stringify(tableState));
}

function loadTable() {
    const savedState = localStorage.getItem("ganttTableState");
    if (!savedState) return false;

    const { headers, rowsData } = JSON.parse(savedState);
    const table = document.querySelector("#table-v1");
    const theadRow = table.querySelector("thead tr");
    const tbody = table.querySelector("tbody");

    theadRow.innerHTML = "";
    headers.forEach((headerText, index) => {
        const cell = document.createElement(index < 4 ? "td" : "th");
        cell.textContent = headerText;
        theadRow.appendChild(cell);
    });

    tbody.innerHTML = "";
    rowsData.forEach(rowData => {
        const tr = document.createElement("tr");
        rowData.forEach(cellText => {
            const td = document.createElement("td");
            td.textContent = cellText;
            td.contentEditable = "true";
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });

    return true;
}

function initTable() {
    var table = document.querySelector("#table-v1");

    if (!loadTable()) {
        // Inicializa las 52 semanas del año reglamentarias
        for (var i = 1; i <= 52; i++) {
            agregarColumna(table, `Semana ${i}`);
        }
    }

    updateTable();
    onCambiosTabla();
}

// --- OBSERVADOR EN TIEMPO REAL ---

function onCambiosTabla() {
    const table = document.querySelector("table tbody");
    if (!table) return;

    const observer = new MutationObserver((mutations) => {
        observer.disconnect();
        updateTable();
        saveTable();
        reconectar();
    });

    function reconectar() {
        observer.observe(table, {
            characterData: true,
            subtree: true,
            childList: true
        });
    }

    reconectar();
}

// --- EVENTOS ---

document.querySelector("button#add-row").addEventListener("click", onAddRowClick);

document.querySelector("#clear-storage").addEventListener("click", function () {
    localStorage.removeItem("ganttTableState");
    location.reload();
});

initTable();

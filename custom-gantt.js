
import { GanttFileParser } from "./tools/data_import.js";

let ganttTasks = [];
let gantt = new window.Gantt("#frappe-gantt",[],{
  columns: [{ type: "name", width: 250, text: "Tasks" }],
});

const parser = new GanttFileParser();
let uploadDialog = document.querySelector("file-upload-dialog#uploader");
uploadDialog.addEventListener("file-submitted", async (event) => {
    const file = event.detail.file;
    if (!file) return;

    try {
        ganttTasks = await parser.processFile(file);
        console.log("Tareas procesadas con éxito:",ganttTasks);
        gantt.refresh(ganttTasks);
    } catch (error) {
        console.error("Error al procesar el archivo:", error.message);
        alert(error.message);
    }
});

// Use .refresh to update the chart

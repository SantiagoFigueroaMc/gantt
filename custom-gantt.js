
import { GanttFileParser } from "./tools/data_import.js";

let ganttTasks = [];
let gantt = new window.Gantt("#frappe-gantt",[],{
  readonly: false,
  view_mode_select: true,
  bar_height: 15,
  padding: 14,
  infinite_padding: false,
  is_tree: true,
  task_add_icon_position: ['after'],
  allow_dependency_creation: true,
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


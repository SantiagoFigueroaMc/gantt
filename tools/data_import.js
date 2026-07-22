/**
 * Input file formats:
 *  JSON (tasks list)
 *  CSV (comma separated values)
 *  XLS (tab separated values)
 *  
 * Inpute Date formats:
 * - yyyy-MM-dd, yyyy/MM/dd
 * - dd-MM-yyyy, dd/MM/yyyy
 * - yy-MM-dd, yyyy/MM/dd
 * - dd-MM-yy, dd/MM/yy
 * 
 * Expected Columns
 * - id: Task id, required, unique
 * - name: Task name, required
 * - start: Start date, nullable
 * - end: End date, nullable
 * - owner: Worker name, nullable
 * - dependencies: Previous task name, nullable
 * - parent: Parent task name, nullable
 * - progress: Float number between 0 and 1 to represent task completition, nullable
 */

/**
 * Clase para procesar archivos de entrada (JSON, CSV, XLS/TSV)
 * y convertirlos al formato requerido por la Carta Gantt.
 */
export class GanttFileParser {
  /**
   * Procesa un objeto File y devuelve un array de tareas normalizado.
   * @param {File} file - El archivo subido por el usuario en el input type="file"
   * @returns {Promise<Array>} Array de objetos con el formato esperado
   */
  async processFile(file) {
    if (!file) throw new Error("No se proporcionó ningún archivo.");

    const extension = file.name.split('.').pop().toLowerCase();
    const textContent = await this.#readFileAsText(file);
    let rawData = [];

    // 1. Parsear el archivo según su tipo
    switch (extension) {
      case 'json':
        rawData = JSON.parse(textContent);
        break;
      case 'csv':
        rawData = this.#parseDelimitedText(textContent, ';');
        break;
      case 'xls':
      case 'tsv':
        // Se asume que el XLS viene exportado como valores separados por tabulaciones (TSV)
        rawData = this.#parseDelimitedText(textContent, '\t');
        break;
      default:
        throw new Error(`Formato de archivo no soportado: .${extension}. Use JSON, CSV o XLS.`);
    }

    // 2. Normalizar y validar la información
    return this.#normalizeData(rawData);
  }

  /**
   * Lee el archivo de forma asíncrona.
   * @param {File} file 
   * @returns {Promise<string>}
   */
  #readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error("Error al leer el archivo."));
      reader.readAsText(file);
    });
  }

  /**
   * Convierte un texto delimitado (CSV o TSV) en un array de objetos JSON.
   * @param {string} text - Contenido del archivo
   * @param {string} delimiter - Delimitador (',' o '\t')
   * @returns {Array} 
   */
  #parseDelimitedText(text, delimiter) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length === 0) return [];

    const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase());
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue; // Evitar líneas vacías

      const values = line.split(delimiter);
      const row = {};

      headers.forEach((header, index) => {
        row[header] = values[index] ? values[index].trim() : null;
      });

      data.push(row);
    }

    return data;
  }

  /**
   * Valida columnas requeridas, unicidad y formatea los datos.
   * @param {Array} rawData 
   * @returns {Array}
   */
  #normalizeData(rawData) {
    const normalizedTasks = [];
    const seenIds = new Set();

    for (const item of rawData) {
      const id = item.id;
      const name = item.name ? String(item.name).trim() : null;

      // Validación 1: El nombre es requerido
      if (!name) {
        console.warn("Se saltó una tarea porque no tiene la columna 'name'.", item);
        continue;
      }

      // Validación 2: El nombre debe ser único
      if (seenIds.has(id)) {
        throw new Error(`Error de validación: El id de la tarea "${name}" está duplicado.`);
      }
      seenIds.add(id);

      normalizedTasks.push({
        id: item.id,
        name: name,
        start: this.#parseDate(item.start),
        end: this.#parseDate(item.end),
        owner: item.owner ? String(item.owner).trim() : null,
        dependencies: item.dependencies ? String(item.dependencies).trim() : null,
        parent: item.parent ? String(item.parent).trim() : null,
        progress: item.progress ? Number(item.progress.replace(",","."))*100 : null,
        dependencies: item.dependencies ? String(item.dependencies).trim() : null,
        is_group: item.is_group ? Boolean(item.is_group) : false,
        parent: item.parent ? String(item.parent).trim() : null,
      });
    }

    return normalizedTasks;
  }

  /**
   * Convierte los formatos de fecha permitidos a un objeto Date o string ISO estándar.
   * @param {string} dateString 
   * @returns {string|null} Devuelve la fecha en formato ISO (YYYY-MM-DD) o null
   */
  #parseDate(dateString) {
    if (!dateString) return null;
    
    // Unificar separadores (cambiar '/' a '-')
    const cleanDate = String(dateString).trim().replace(/\//g, '-');

    // Regex para yyyy-MM-dd
    const regexYMD = /^(\d{4})-(\d{2})-(\d{2})$/;
    let match = cleanDate.match(regexYMD);
    if (match) {
      // Formato ISO estándar: devolvemos tal cual para compatibilidad con inputs type="date"
      return `${match[1]}-${match[2]}-${match[3]}`; 
    }

    // Regex para dd-MM-yyyy
    const regexDMY = /^(\d{2})-(\d{2})-(\d{4})$/;
    match = cleanDate.match(regexDMY);
    if (match) {
      // Transformar a formato ISO: YYYY-MM-DD
      return `${match[3]}-${match[2]}-${match[1]}`;
    }

    // Regex para dd-MM-yy
    const regexDMy = /^(\d{2})-(\d{2})-(\d{2})$/;
    match = cleanDate.match(regexDMy);
    if (match) {
      // Transformar a formato ISO: YYYY-MM-DD
      return `20${match[3]}-${match[2]}-${match[1]}`;
    }

    // Fallback: si el navegador lo puede procesar nativamente
    const fallbackDate = new Date(dateString);
    if (!isNaN(fallbackDate.getTime())) {
      return fallbackDate.toISOString().split('T')[0];
    }

    console.warn(`Formato de fecha inválido o no reconocido: ${dateString}`);
    return null;
  }

  #generateUuid(obj) {
    const {name, start, end, parent, owner, dependencies} = obj;

    const raw_string = `${name}-${start}-${end}-${parent}-${owner}-${dependencies}`;

    let hash = 2166136261;
    for (let i = 0; i<raw_string.length; i++) {
      hash ^= raw_string.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    return Math.abs(hash);
  }
}

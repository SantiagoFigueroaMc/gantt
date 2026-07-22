class FileUploadDialog extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        *, *::before, *::after {
          box-sizing: border-box;
        }

        button {
          cursor: pointer;
          font-family: inherit;
        }

        .btn-primary {
          background-color: #2563eb;
          color: white;
          border: none;
          padding: 0.6rem 1.2rem;
          border-radius: 6px;
          font-weight: 500;
          transition: background-color 0.2s;
        }

        .btn-primary:hover {
          background-color: #1d4ed8;
        }

        .btn-secondary {
          background-color: #e5e7eb;
          color: #374151;
          border: none;
          padding: 0.6rem 1.2rem;
          border-radius: 6px;
          font-weight: 500;
        }

        .btn-secondary:hover {
          background-color: #d1d5db;
        }

        .btn-close {
          background: transparent;
          border: none;
          font-size: 1.5rem;
          color: #6b7280;
        }

        .btn-close:hover {
          color: #111827;
        }

        .custom-dialog {
          border: none;
          border-radius: 12px;
          padding: 1.5rem;
          width: 100%;
          max-width: 420px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }

        .custom-dialog::backdrop {
          background-color: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(2px);
        }

        .dialog-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }

        .dialog-header h3 {
          margin: 0;
          font-size: 1.25rem;
          color: #1f2937;
        }

        .dialog-body {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .file-label {
          font-size: 0.875rem;
          color: #4b5563;
          font-weight: 500;
        }

        .dialog-body input[type="file"] {
          font-size: 0.875rem;
          color: #4b5563;
          padding: 0.5rem;
          border: 2px dashed #d1d5db;
          border-radius: 6px;
          width: 100%;
        }

        .dialog-footer {
          display: flex;
          justify-content: flex-end;
          gap: 0.75rem;
          margin-top: 1rem;
        }
      </style>

      <!-- Botón para abrir el componente -->
      <button id="openDialogBtn" class="btn-primary">Subir Archivo</button>

      <!-- Elemento Dialog nativo -->
      <dialog id="uploadDialog" class="custom-dialog">
        <div class="dialog-header">
          <h3>Importar Archivos</h3>
          <button id="closeDialogBtn" class="btn-close" aria-label="Cerrar">&times;</button>
        </div>

        <form id="uploadForm" class="dialog-body">
          <label for="fileInput" class="file-label">
            Selecciona un archivo (JSON, CSV o XLS):
          </label>
          
          <input 
            type="file" 
            id="fileInput" 
            name="dataFile" 
            accept=".json, .csv, .xls, application/json, text/csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required
          />

          <div class="dialog-footer">
            <button type="button" id="cancelBtn" class="btn-secondary">Cancelar</button>
            <button type="submit" class="btn-primary">Confirmar</button>
          </div>
        </form>
      </dialog>
    `;
  }

  setupListeners() {
    const shadow = this.shadowRoot;
    const openDialogBtn = shadow.getElementById('openDialogBtn');
    const closeDialogBtn = shadow.getElementById('closeDialogBtn');
    const cancelBtn = shadow.getElementById('cancelBtn');
    const uploadDialog = shadow.getElementById('uploadDialog');
    const uploadForm = shadow.getElementById('uploadForm');
    const fileInput = shadow.getElementById('fileInput');

    openDialogBtn.addEventListener('click', () => {
      uploadDialog.showModal();
    });

    closeDialogBtn.addEventListener('click', () => {
      uploadDialog.close();
    });

    cancelBtn.addEventListener('click', () => {
      uploadDialog.close();
    });

    uploadDialog.addEventListener('click', (event) => {
      const dialogDimensions = uploadDialog.getBoundingClientRect();
      if (
        event.clientX < dialogDimensions.left ||
        event.clientX > dialogDimensions.right ||
        event.clientY < dialogDimensions.top ||
        event.clientY > dialogDimensions.bottom
      ) {
        uploadDialog.close();
      }
    });

    uploadForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const selectedFile = fileInput.files[0];

      if (selectedFile) {
        // Disparar un evento personalizado hacia afuera con el archivo seleccionado
        const customEvent = new CustomEvent('file-submitted', {
          detail: { file: selectedFile },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(customEvent);

        uploadDialog.close();
        uploadForm.reset();
      }
    });
  }
}

customElements.define('file-upload-dialog', FileUploadDialog);

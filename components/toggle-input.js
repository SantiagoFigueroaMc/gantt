/**
 * Checkbox input shown as a pill with text or icon
 */

class ToggleInput extends HTMLElement {
  constructor() {
    super();
    // Adjuntamos el Shadow DOM para encapsular el markup y los estilos
    this.attachShadow({ mode: 'open' });

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-block;
          --pill-bg: #e2e8f0;
          --pill-color: #334155;
          --pill-bg-active: #2563eb;
          --pill-color-active: #ffffff;
          --pill-hover: #cbd5e1;
        }

        .pill-container {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 8px 16px;
          border-radius: 9999px; /* Forma de píldora */
          background-color: var(--pill-bg);
          color: var(--pill-color);
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
          user-select: none;
        }

        /* Ocultamos el checkbox real, pero lo mantenemos accesible */
        input[type="checkbox"] {
          position: absolute;
          opacity: 0;
          width: 0;
          height: 0;
        }

        /* Estado activo (checked) */
        :host([checked]) .pill-container {
          background-color: var(--pill-bg-active);
          color: var(--pill-color-active);
        }

        /* Estado hover (solo si no está activo) */
        :host(:not([checked])) .pill-container:hover {
          background-color: var(--pill-hover);
        }

        /* Accesibilidad: Indicador de foco por teclado */
        input[type="checkbox"]:focus-visible + .pill-container {
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.3);
          outline: 2px solid var(--pill-bg-active);
          outline-offset: 2px;
        }
        
        /* Contenedor flexible para alinear iconos y texto */
        .content {
          display: flex;
          align-items: center;
          gap: 6px;
        }
      </style>

      <label>
        <input type="checkbox" />
        <div class="pill-container">
          <div class="content">
            <!-- El slot permite al consumidor inyectar iconos o texto -->
            <slot></slot>
          </div>
        </div>
      </label>
    `;
  }

  connectedCallback() {
    this.checkbox = this.shadowRoot.querySelector('input');
    
    // Sincronizar el estado inicial si el atributo ya existe en el HTML
    if (this.hasAttribute('checked')) {
      this.checkbox.checked = true;
    }

    // Bind del evento para mantener el contexto
    this._boundHandleChange = this._handleChange.bind(this);
    this.checkbox.addEventListener('change', this._boundHandleChange);
  }

  disconnectedCallback() {
    // Limpieza de eventos para prevenir memory leaks
    this.checkbox.removeEventListener('change', this._boundHandleChange);
  }

  // Escuchar cambios en el atributo desde el exterior
  static get observedAttributes() {
    return ['checked'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'checked' && this.checkbox) {
      this.checkbox.checked = newValue !== null;
    }
  }

  // Manejo del estado interno y comunicación con el exterior
  _handleChange(event) {
    const isChecked = event.target.checked;
    
    if (isChecked) {
      this.setAttribute('checked', '');
    } else {
      this.removeAttribute('checked');
    }

    // Despachamos un evento personalizado para que el resto de la aplicación pueda reaccionar
    this.dispatchEvent(new CustomEvent('toggle-change', {
      detail: { checked: isChecked },
      bubbles: true,
      composed: true // Permite que el evento atraviese el Shadow DOM
    }));
  }

  // API del componente: Getters y Setters
  get checked() {
    return this.hasAttribute('checked');
  }

  set checked(val) {
    if (val) {
      this.setAttribute('checked', '');
    } else {
      this.removeAttribute('checked');
    }
  }
}

customElements.define('toggle-input', ToggleInput);

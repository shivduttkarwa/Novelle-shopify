class ContactForm extends HTMLElement {
  connectedCallback() {
    this.errors = this.querySelector('.contact-errors');
    if (this.errors) this.errors.focus({ preventScroll: true });

    this.controls = [];
    this.querySelectorAll('select.contact-select').forEach((select) => this.enhance(select));

    this.onDocumentClick = (event) => {
      if (!this.controls.some((ui) => ui.contains(event.target))) this.closeAll();
    };
    document.addEventListener('click', this.onDocumentClick);
  }

  disconnectedCallback() {
    document.removeEventListener('click', this.onDocumentClick);
  }

  closeAll(except) {
    this.controls.forEach((ui) => {
      if (ui === except) return;
      ui.classList.remove('is-open');
      ui.querySelector('.contact-select-button').setAttribute('aria-expanded', 'false');
    });
  }

  enhance(select) {
    if (select.dataset.enhanced) return;
    select.dataset.enhanced = 'true';
    select.classList.add('contact-select-native');
    select.setAttribute('aria-hidden', 'true');
    select.tabIndex = -1;

    const id = select.id;
    const label = this.querySelector(`label[for="${id}"]`);
    const ui = document.createElement('div');
    const button = document.createElement('button');
    const value = document.createElement('span');
    const icon = document.createElement('span');
    const list = document.createElement('div');
    const items = [];

    ui.className = 'contact-select-ui';
    button.type = 'button';
    button.className = 'contact-select-button';
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', `${id}-list`);
    value.className = 'contact-select-value';
    value.id = `${id}-value`;
    if (label) {
      if (!label.id) label.id = `${id}-label`;
      button.setAttribute('aria-labelledby', `${label.id} ${value.id}`);
    } else {
      button.setAttribute('aria-labelledby', value.id);
    }
    icon.className = 'contact-select-icon';
    icon.setAttribute('aria-hidden', 'true');
    list.className = 'contact-select-list';
    list.id = `${id}-list`;
    list.setAttribute('role', 'listbox');
    if (label) list.setAttribute('aria-labelledby', label.id);
    list.tabIndex = -1;

    button.append(value, icon);
    ui.append(button, list);
    select.insertAdjacentElement('afterend', ui);

    const sync = () => {
      const option = select.options[select.selectedIndex] || select.options[0];
      value.textContent = option ? option.textContent : '';
      items.forEach((item) => {
        const selected = item.dataset.value === select.value;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
      });
    };

    const setOpen = (open) => {
      this.closeAll(open ? ui : null);
      ui.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        window.requestAnimationFrame(() => {
          (items.find((item) => item.dataset.value === select.value) || items[0] || button).focus();
        });
      }
    };

    const move = (step) => {
      let current = items.indexOf(document.activeElement);
      if (current < 0) current = items.findIndex((item) => item.dataset.value === select.value);
      items[(current + step + items.length) % items.length].focus();
    };

    const choose = (item) => {
      select.value = item.dataset.value;
      sync();
      select.dispatchEvent(new Event('change', { bubbles: true }));
      setOpen(false);
      button.focus();
    };

    [...select.options].forEach((option) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'contact-select-option';
      item.dataset.value = option.value;
      item.textContent = option.textContent;
      item.setAttribute('role', 'option');
      item.addEventListener('click', () => choose(item));
      item.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          move(1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          move(-1);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          button.focus();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          choose(item);
        } else if (event.key === 'Tab') {
          setOpen(false);
        }
      });
      items.push(item);
      list.append(item);
    });

    button.addEventListener('click', () => setOpen(!ui.classList.contains('is-open')));
    button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      }
    });

    select.addEventListener('change', sync);
    this.controls.push(ui);
    sync();
  }
}

if (!customElements.get('contact-form')) customElements.define('contact-form', ContactForm);

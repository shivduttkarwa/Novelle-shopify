class ArticleComments extends HTMLElement {
  connectedCallback() {
    this.textarea = this.querySelector('.comment-composer textarea');
    if (!this.textarea) return;
    this.resize = this.resize.bind(this);
    this.textarea.addEventListener('input', this.resize);
    this.resize();
  }

  disconnectedCallback() {
    if (this.textarea) this.textarea.removeEventListener('input', this.resize);
  }

  resize() {
    this.textarea.style.height = 'auto';
    this.textarea.style.height = Math.min(this.textarea.scrollHeight, 112) + 'px';
  }
}

if (!customElements.get('article-comments')) customElements.define('article-comments', ArticleComments);

const qr = document.querySelector('[data-gift-card-qr]');
if (qr && window.QRCode) {
  new window.QRCode(qr, { text: qr.dataset.text, width: 120, height: 120 });
}

const printButton = document.querySelector('[data-gift-card-print]');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}

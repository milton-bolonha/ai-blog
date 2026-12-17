let pending;

// Keep the prototype's PDF library lazy: only the book export needs it.
export function loadPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        pending = undefined;
        reject(new Error('Não foi possível carregar a biblioteca de PDF.'));
      };
      const timeout = setTimeout(fail, 15000);
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = () => {
        clearTimeout(timeout);
        if (window.jspdf) resolve(window.jspdf.jsPDF);
        else fail();
      };
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return pending;
}

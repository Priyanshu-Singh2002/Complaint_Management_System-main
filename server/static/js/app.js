document.addEventListener("DOMContentLoaded", function () {

  // Auto dismiss alerts
  setTimeout(() => {
    document.querySelectorAll('.alert').forEach(alert => {
      alert.classList.remove('show');
    });
  }, 4000);

  // Button loading state (ALL forms)
  document.querySelectorAll("form").forEach(form => {
    form.addEventListener("submit", function () {

      const btn = form.querySelector("button[type='submit']");

      if (btn) {
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = "Processing...";
        btn.disabled = true;
      }

    });
  });

});


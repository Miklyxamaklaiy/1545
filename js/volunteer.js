(() => {
  const form = document.getElementById('volunteerForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Заявка отправлена (демо). В полной версии это будет сохраняться в базе данных.');
    form.reset();
  });
})();
// Common frame for every section: a back link, the section name and its content.
export async function renderSection(container, section) {
  container.innerHTML = `
    <section class="screen section-screen">
      <a class="back" href="#/">&lt; Back</a>
      <h1 class="title">${section.label}</h1>
      <div class="level box">
        <p class="loading">Loading level...</p>
      </div>
    </section>`;

  container.querySelector('.back').focus();
  const level = container.querySelector('.level');
  if (!section.render) {
    return;
  }
  try {
    await section.render(level);
  } catch (error) {
    console.error(error);
    level.innerHTML = '<p class="game-over">Game over</p><p>This data is not available right now. Try again later.</p>';
  }
}

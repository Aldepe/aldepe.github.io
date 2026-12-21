// Common frame for every section: a back link and the section name.
export function renderSection(container, section) {
  container.innerHTML = `
    <section class="screen section-screen">
      <a class="back" href="#/">&lt; Back</a>
      <h1 class="title">${section.label}</h1>
      <div class="level box">
        <p>Loading level...</p>
      </div>
    </section>`;

  container.querySelector('.back').focus();
}

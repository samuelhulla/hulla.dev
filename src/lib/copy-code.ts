document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) =>
  button.addEventListener('click', async () => {
    const label = button.querySelector('[data-copy-label]')
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '')
      if (label) label.textContent = 'Copied'
    } catch {
      if (label) label.textContent = 'Copy failed'
    }
    setTimeout(() => {
      if (label) label.textContent = 'Copy'
    }, 1800)
  })
)

const navbarMount = document.getElementById('navbar');
if (navbarMount) {
  fetch('componentes/navbar.html?v=20261117-4', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('No se pudo cargar la barra de navegación.');
      return response.text();
    })
    .then(html => {
      navbarMount.innerHTML = html;
      connectNavbarAccount();
    })
    .catch(error => console.error(error));
}

function connectNavbarAccount() {
  const currentPage = window.location.pathname.split('/').pop();
  const returnTo = ['InicioSesion.html', 'Registro.html'].includes(currentPage)
    ? 'inicio.html'
    : currentPage + window.location.search;
  const loginLink = document.querySelector('#navLoginItem a');
  const registerLink = document.querySelector('#navRegisterItem a');
  if (loginLink) loginLink.href = 'InicioSesion.html?return=' + encodeURIComponent(returnTo);
  if (registerLink) registerLink.href = 'Registro.html?return=' + encodeURIComponent(returnTo);

  const loginItem = document.getElementById('navLoginItem');
  const registerItem = document.getElementById('navRegisterItem');
  const accountItem = document.getElementById('navUserItem');
  const logoutItem = document.getElementById('navLogoutItem');
  const logoutButton = document.getElementById('navLogout');

  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      logoutButton.disabled = true;
      try {
        await fetch('api/index.php?action=logout', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store'
        });
      } finally {
        window.location.reload();
      }
    });
  }

  fetch('api/index.php?action=me', { credentials: 'same-origin', cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data?.user) return;
      if (loginItem) loginItem.hidden = true;
      if (registerItem) registerItem.hidden = true;
      if (accountItem) accountItem.hidden = false;
      if (logoutItem) logoutItem.hidden = false;
    })
    .catch(() => {});
}

const footerMount = document.getElementById('footer');
if (footerMount) {
  fetch('componentes/footer.html?v=20261117-4', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('No se pudo cargar el pie de página.');
      return response.text();
    })
    .then(html => { footerMount.innerHTML = html; })
    .catch(error => console.error(error));
}

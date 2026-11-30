const API = 'api/index.php?action=';
const cartItemsEl = document.getElementById('cartItems');
const subtotalEl = document.getElementById('subtotal');
const totalEl = document.getElementById('total');
const itemCountEl = document.getElementById('itemCount');
const toastEl = document.getElementById('toast');

let cartItems = [];

const money = value => new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN'
}).format(Number(value) || 0);

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[char]));

async function request(action, options = {}) {
  const response = await fetch(API + action, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'No se pudo completar la solicitud.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function goToLogin() {
  const returnTo = window.location.pathname.split('/').pop() + window.location.search;
  window.location.href = 'InicioSesion.html?return=' + encodeURIComponent(returnTo);
}

function renderEmpty(message, needsLogin = false) {
  const action = needsLogin
    ? '<a href="InicioSesion.html?return=carrito.html">INICIAR SESIÓN</a>'
    : '<a href="instrumento.html">VOLVER AL CATÁLOGO</a>';
  cartItemsEl.innerHTML = '<div class="empty-cart"><div>♬</div><h3>' +
    (needsLogin ? 'Inicia sesión para ver tu carrito' : 'Tu carrito está vacío') +
    '</h3><p>' + escapeHtml(message) + '</p>' + action + '</div>';
  subtotalEl.textContent = money(0);
  totalEl.textContent = money(0);
  itemCountEl.textContent = '0';
  document.getElementById('checkoutBtn').disabled = true;
}

function renderCart() {
  if (!cartItems.length) {
    renderEmpty('Explora el catálogo y agrega los instrumentos que te interesan.');
    return;
  }

  let subtotal = 0;
  let count = 0;
  cartItemsEl.innerHTML = cartItems.map(item => {
    const id = Number(item.idproducto);
    const quantity = Number(item.cantidad);
    const stock = Number(item.stock);
    const price = Number(item.precio);
    const lineTotal = price * quantity;
    count += quantity;
    subtotal += lineTotal;
    const name = escapeHtml(item.nombre);
    const artwork = item.imagen
      ? '<div class="product-art"><img src="' + escapeHtml(item.imagen) + '" alt="' + name + '" onerror="this.style.display=\'none\';this.nextElementSibling.hidden=false"><span hidden>♫</span></div>'
      : '<div class="product-art"><span>♫</span><small>' + escapeHtml(item.categoria || 'INSTRUMENTO') + '</small></div>';

    return '<article class="cart-item" data-id="' + id + '">' + artwork +
      '<div class="product-info"><span class="category">' + escapeHtml(item.categoria || 'INSTRUMENTO MUSICAL') +
      '</span><h3>' + name + '</h3><p>Precio unitario: ' + money(price) + ' · ' + stock + ' disponibles</p>' +
      '<button class="remove-btn" type="button" data-action="remove" data-id="' + id + '">Eliminar</button></div>' +
      '<div class="quantity" aria-label="Cantidad de ' + name + '"><button class="qty-minus" type="button" aria-label="Restar" data-action="minus" data-id="' + id + '">−</button>' +
      '<span class="qty-value">' + quantity + '</span><button class="qty-plus" type="button" aria-label="Sumar" data-action="plus" data-id="' + id + '" ' +
      (quantity >= stock ? 'disabled' : '') + '>+</button></div><strong class="item-price">' + money(lineTotal) + '</strong></article>';
  }).join('');

  subtotalEl.textContent = money(subtotal);
  totalEl.textContent = money(subtotal);
  itemCountEl.textContent = String(count);
  document.getElementById('checkoutBtn').disabled = false;
}

async function loadCart() {
  try {
    const data = await request('cart');
    cartItems = data.items || [];
    renderCart();
    return true;
  } catch (error) {
    cartItems = [];
    renderEmpty(error.status === 401 ? 'Accede a tu cuenta para consultar tus artículos.' : error.message, error.status === 401);
    return false;
  }
}

async function addProduct(id) {
  const existing = cartItems.find(item => Number(item.idproducto) === Number(id));
  if (existing) {
    await request('cart', {
      method: 'PUT',
      body: JSON.stringify({ idproducto: Number(id), cantidad: Number(existing.cantidad) + 1 })
    });
  } else {
    await request('cart', {
      method: 'POST',
      body: JSON.stringify({ idproducto: Number(id), cantidad: 1 })
    });
  }
  await loadCart();
  showToast('Instrumento agregado al carrito.');
}

async function buyNow(id) {
  const result = await request('buy', {
    method: 'POST',
    body: JSON.stringify({ idproducto: Number(id) })
  });
  showToast('Pedido #' + result.pedido + ' creado; el pago quedó pendiente.');
  await loadCart();
}

async function addFromCatalog(query, action) {
  const data = await request('products&q=' + encodeURIComponent(query));
  const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const product = (data.products || []).find(item =>
    item.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === normalized
  );

  if (!product) {
    showToast('Ese instrumento todavía no tiene una publicación en la base de datos.');
    return;
  }

  const isLoggedIn = await loadCart();
  if (!isLoggedIn) {
    goToLogin();
    return;
  }

  try {
    if (action === 'comprar') await buyNow(product.idproducto);
    else await addProduct(product.idproducto);
    const params = new URLSearchParams(window.location.search);
    params.delete('accion');
    params.delete('buscar');
    history.replaceState({}, '', window.location.pathname + (params.toString() ? '?' + params.toString() : ''));
  } catch (error) {
    if (error.status === 401) goToLogin();
    else showToast(error.message);
  }
}

cartItemsEl.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const item = cartItems.find(product => Number(product.idproducto) === id);
  if (!item) return;

  try {
    if (button.dataset.action === 'remove') {
      await request('cart', { method: 'DELETE', body: JSON.stringify({ idproducto: id }) });
      showToast('Artículo eliminado del carrito.');
    } else {
      const quantity = Number(item.cantidad) + (button.dataset.action === 'plus' ? 1 : -1);
      if (quantity < 1) return;
      await request('cart', { method: 'PUT', body: JSON.stringify({ idproducto: id, cantidad: quantity }) });
    }
    await loadCart();
  } catch (error) {
    showToast(error.message);
  }
});

document.getElementById('checkoutBtn').addEventListener('click', async () => {
  if (!cartItems.length) {
    showToast('Agrega al menos un instrumento para continuar.');
    return;
  }
  try {
    const result = await request('checkout', {
      method: 'POST',
      body: JSON.stringify({
        metodo_pago: 'contra_entrega',
        productos: cartItems.map(item => Number(item.idproducto))
      })
    });
    showToast('Pedido #' + result.pedido + ' creado; el pago quedó pendiente.');
    await loadCart();
  } catch (error) {
    if (error.status === 401) goToLogin();
    else showToast(error.message);
  }
});

async function initCartPage() {
  const params = new URLSearchParams(window.location.search);
  const query = params.get('buscar');
  const action = params.get('accion');
  if (query && ['carrito', 'comprar'].includes(action)) {
    try {
      await addFromCatalog(query, action);
    } catch (error) {
      if (error.status === 401) goToLogin();
      else showToast(error.message);
    }
    return;
  }
  await loadCart();
}

initCartPage();

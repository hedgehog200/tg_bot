// Telegram Web App API
const tg = window.Telegram?.WebApp;

if (tg) {
	// Инициализация Telegram Web App
	tg.expand();
	tg.enableClosingConfirmation();
	
	// Настройка темы Telegram
	if (tg.colorScheme === 'dark') {
		document.body.classList.add('dark-theme');
	}
	
	// Обновление цветов в зависимости от темы Telegram
	tg.setHeaderColor(tg.themeParams.bg_color || '#212121');
	tg.setBackgroundColor(tg.themeParams.bg_color || '#212121');
}

const state = {
	products: [],
	cart: new Map(),
};

// Форматирование цены
function formatPrice(p) {
	return new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		minimumFractionDigits: 0,
	}).format(p);
}

// Уведомления
function showNotification(message, type = 'success') {
	const notification = document.getElementById('notification');
	notification.textContent = message;
	notification.className = `notification ${type}`;
	notification.style.display = 'block';
	
	setTimeout(() => {
		notification.style.display = 'none';
	}, 3000);
}

// Отображение информации о пользователе
function renderUserInfo() {
	const userInfo = document.getElementById('user-info');
	if (tg?.initDataUnsafe?.user) {
		const user = tg.initDataUnsafe.user;
		userInfo.innerHTML = `
			<div class="user-avatar">${user.first_name?.[0] || 'U'}</div>
			<div class="user-name">${user.first_name || 'Пользователь'}</div>
		`;
	} else {
		userInfo.innerHTML = '<div class="user-name">Демо режим</div>';
	}
}

// Рендеринг каталога
function renderCatalog() {
	const root = document.getElementById('products-grid');
	root.innerHTML = '';
	
	if (state.products.length === 0) {
		root.innerHTML = '<div class="empty">Загрузка товаров...</div>';
		return;
	}
	
	state.products.forEach(product => {
		const card = document.createElement('div');
		card.className = 'product-card';
		const inCart = state.cart.get(product.id) || 0;
		
		card.innerHTML = `
			<div class="product-image">
				${product.image ? `<img src="${product.image}" alt="${product.name}" onerror="this.style.display='none'">` : ''}
				<div class="product-placeholder">${product.name[0]}</div>
			</div>
			<div class="product-content">
				<h3 class="product-name">${product.name}</h3>
				<p class="product-description">${product.description}</p>
				<div class="product-footer">
					<div class="product-price">${formatPrice(product.price)}</div>
					${inCart > 0 ? `
						<div class="product-qty-controls">
							<button class="qty-btn" data-action="decrease" data-id="${product.id}" aria-label="Уменьшить">−</button>
							<span class="qty-value">${inCart}</span>
							<button class="qty-btn" data-action="increase" data-id="${product.id}" aria-label="Увеличить">+</button>
						</div>
					` : `
						<button class="add-to-cart-btn" data-id="${product.id}">
							<span>В корзину</span>
						</button>
					`}
				</div>
			</div>
		`;
		
		// Обработчики событий
		const addBtn = card.querySelector('.add-to-cart-btn');
		if (addBtn) {
			addBtn.addEventListener('click', () => addToCart(product.id));
		}
		
		const qtyBtns = card.querySelectorAll('.qty-btn');
		qtyBtns.forEach(btn => {
			btn.addEventListener('click', () => {
				const action = btn.dataset.action;
				if (action === 'increase') {
					addToCart(product.id);
				} else {
					changeQty(product.id, -1);
				}
			});
		});
		
		root.appendChild(card);
	});
}

// Добавление в корзину
function addToCart(productId) {
	const current = state.cart.get(productId) || 0;
	state.cart.set(productId, current + 1);
	updateCart();
	showNotification('Товар добавлен в корзину', 'success');
	
	// Вибрация (если доступна)
	if (tg?.HapticFeedback) {
		tg.HapticFeedback.impactOccurred('light');
	}
}

// Изменение количества
function changeQty(productId, delta) {
	const current = state.cart.get(productId) || 0;
	const next = Math.max(0, current + delta);
	
	if (next === 0) {
		state.cart.delete(productId);
	} else {
		state.cart.set(productId, next);
	}
	
	updateCart();
	
	if (tg?.HapticFeedback) {
		tg.HapticFeedback.impactOccurred('light');
	}
}

// Обновление корзины
function updateCart() {
	renderCart();
	renderCatalog(); // Обновляем каталог для отображения количества
	updateCartTotal();
}

// Рендеринг корзины
function renderCart() {
	const cartItems = document.getElementById('cart-items');
	const cartEmpty = document.getElementById('cart-empty');
	const cartActions = document.getElementById('cart-actions');
	
	if (state.cart.size === 0) {
		cartItems.innerHTML = '';
		cartEmpty.style.display = 'block';
		cartActions.style.display = 'none';
		return;
	}
	
	cartEmpty.style.display = 'none';
	cartActions.style.display = 'block';
	
	cartItems.innerHTML = '';
	
	let total = 0;
	
	state.cart.forEach((qty, productId) => {
		const product = state.products.find(p => p.id === productId);
		if (!product) return;
		
		const itemTotal = product.price * qty;
		total += itemTotal;
		
		const item = document.createElement('div');
		item.className = 'cart-item';
		item.innerHTML = `
			<div class="cart-item-info">
				<div class="cart-item-name">${product.name}</div>
				<div class="cart-item-price">${formatPrice(product.price)} × ${qty} = ${formatPrice(itemTotal)}</div>
			</div>
			<div class="cart-item-controls">
				<button class="cart-qty-btn" data-action="decrease" data-id="${productId}">−</button>
				<span class="cart-qty-value">${qty}</span>
				<button class="cart-qty-btn" data-action="increase" data-id="${productId}">+</button>
				<button class="cart-remove-btn" data-action="remove" data-id="${productId}" aria-label="Удалить">×</button>
			</div>
		`;
		
		const btns = item.querySelectorAll('button');
		btns.forEach(btn => {
			btn.addEventListener('click', () => {
				const action = btn.dataset.action;
				if (action === 'remove') {
					state.cart.delete(productId);
					updateCart();
					showNotification('Товар удален из корзины', 'info');
				} else if (action === 'decrease') {
					changeQty(productId, -1);
				} else {
					changeQty(productId, 1);
				}
			});
		});
		
		cartItems.appendChild(item);
	});
	
	// Обновляем итоговую сумму в кнопке
	const submitTotal = document.getElementById('submit-total');
	if (submitTotal) {
		submitTotal.textContent = formatPrice(total);
	}
}

// Обновление итоговой суммы
function updateCartTotal() {
	const cartTotal = document.getElementById('cart-total');
	let total = 0;
	
	state.cart.forEach((qty, productId) => {
		const product = state.products.find(p => p.id === productId);
		if (product) {
			total += product.price * qty;
		}
	});
	
	if (cartTotal) {
		cartTotal.textContent = formatPrice(total);
	}
}

// Загрузка товаров
async function loadProducts() {
	try {
		const res = await fetch('/api/products');
		if (!res.ok) throw new Error('Ошибка загрузки товаров');
		state.products = await res.json();
		renderCatalog();
		updateCart();
	} catch (error) {
		console.error('Ошибка загрузки товаров:', error);
		showNotification('Ошибка загрузки товаров', 'error');
	}
}

// Оформление заказа
async function submitOrder() {
	if (state.cart.size === 0) {
		showNotification('Корзина пуста', 'error');
		return;
	}
	
	const submitBtn = document.getElementById('submit');
	submitBtn.disabled = true;
	submitBtn.innerHTML = '<span>Оформление...</span>';
	
	const items = [...state.cart.entries()].map(([product_id, quantity]) => ({
		product_id,
		quantity
	}));
	
	const note = document.getElementById('note').value?.trim() || '';
	const from_user_id = tg?.initDataUnsafe?.user?.id || null;
	const init_data = tg?.initData || null;
	
	try {
		const res = await fetch('/api/order', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				items,
				note,
				from_user_id,
				init_data
			}),
		});
		
		if (!res.ok) {
			const msg = await res.text();
			throw new Error(msg || 'Ошибка оформления заказа');
		}
		
		// Успех!
		showNotification('✅ Заказ оформлен! Сообщение отправлено в Telegram.', 'success');
		
		if (tg?.HapticFeedback) {
			tg.HapticFeedback.notificationOccurred('success');
		}
		
		// Очищаем корзину
		state.cart.clear();
		document.getElementById('note').value = '';
		updateCart();
		
		// Закрываем Web App через 2 секунды
		setTimeout(() => {
			if (tg) {
				tg.close();
			}
		}, 2000);
		
	} catch (error) {
		console.error('Ошибка оформления заказа:', error);
		showNotification('Ошибка: ' + error.message, 'error');
		
		if (tg?.HapticFeedback) {
			tg.HapticFeedback.notificationOccurred('error');
		}
	} finally {
		submitBtn.disabled = false;
		const total = [...state.cart.entries()].reduce((sum, [productId, qty]) => {
			const product = state.products.find(p => p.id === productId);
			return sum + (product ? product.price * qty : 0);
		}, 0);
		submitBtn.innerHTML = `
			<span>Оформить заказ</span>
			<span id="submit-total">${formatPrice(total)}</span>
		`;
	}
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
	renderUserInfo();
	loadProducts();
	
	const submitBtn = document.getElementById('submit');
	if (submitBtn) {
		submitBtn.addEventListener('click', submitOrder);
	}
	
	// Обновляем корзину при загрузке
	updateCart();
});

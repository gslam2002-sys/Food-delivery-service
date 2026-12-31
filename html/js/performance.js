const storeConfig = {
  storeName: "جيبلي معك",
  defaultFee: 10,
  freeDeliveryThreshold: 100
};

const restaurants = [
  {
    id: 1,
    name: "مشويات الشام",
    category: "grills",
    rating: 4.9,
    deliveryTime: 25,
    fee: 8,
    desc: "مشويات على الفحم ومقبلات طازجة.",
    menu: [
      { id: 101, name: "مشاوي مشكل", price: 85, category: "الأطباق الرئيسية" },
      { id: 102, name: "حمص بالطحينة", price: 12, category: "المقبلات" },
      { id: 103, name: "عصير ليمون", price: 10, category: "المشروبات" }
    ]
  },
  {
    id: 2,
    name: "بيتزا نابولي",
    category: "pizza",
    rating: 4.7,
    deliveryTime: 30,
    fee: 10,
    desc: "بيتزا إيطالية مخبوزة في الفرن.",
    menu: [
      { id: 201, name: "بيتزا مارجريتا", price: 30, category: "الأطباق الرئيسية" },
      { id: 202, name: "أصابع موزاريلا", price: 18, category: "المقبلات" },
      { id: 203, name: "كولا باردة", price: 6, category: "المشروبات" }
    ]
  },
  {
    id: 3,
    name: "حلويات القصر",
    category: "desserts",
    rating: 4.8,
    deliveryTime: 20,
    fee: 8,
    desc: "حلويات شرقية وغربية يومياً.",
    menu: [
      { id: 301, name: "كنافة نابلسية", price: 25, category: "الأطباق الرئيسية" },
      { id: 302, name: "بقلاوة", price: 15, category: "المقبلات" },
      { id: 303, name: "قهوة عربية", price: 8, category: "المشروبات" }
    ]
  }
];

const CART_STORAGE_KEY = "lq_cart_v1";
const SELECTED_RESTAURANT_KEY = "lq_selected_restaurant_v1";

let cart = loadCartFromStorage();
let selectedRestaurantId = getInitialRestaurantId();
let selectedCategory = "all";
let selectedMenuTab = "الكل";
let toastTimer = null;

function getInitialRestaurantId() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = Number(params.get("restaurant"));
  if (fromQuery && restaurants.some(r => r.id === fromQuery)) {
    return fromQuery;
  }

  try {
    const saved = Number(localStorage.getItem(SELECTED_RESTAURANT_KEY));
    if (saved && restaurants.some(r => r.id === saved)) {
      return saved;
    }
  } catch (_) {}

  return restaurants[0].id;
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (_) {}
}

function showToast(message) {
  let toast = document.getElementById("lq-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "lq-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.style.cssText = [
      "position:fixed",
      "bottom:20px",
      "left:50%",
      "transform:translateX(-50%) translateY(16px)",
      "background:#1f2937",
      "color:#fff",
      "padding:10px 18px",
      "border-radius:10px",
      "font-size:14px",
      "box-shadow:0 10px 25px rgba(0,0,0,0.2)",
      "opacity:0",
      "transition:opacity 0.2s ease, transform 0.2s ease",
      "z-index:9999",
      "pointer-events:none"
    ].join(";");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.opacity = "1";
  toast.style.transform = "translateX(-50%) translateY(0)";

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(-50%) translateY(16px)";
  }, 2200);
}

function showView(viewId) {
  const views = ["restaurants-view", "menu-view", "checkout-view"];
  for (let i = 0; i < views.length; i++) {
    const el = document.getElementById(views[i]);
    if (el) {
      el.style.display = (views[i] === viewId) ? "block" : "none";
    }
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function calculateDeliveryFee(cityName, subtotal) {
  const cleanSubtotal = isNaN(subtotal) ? 0 : Math.max(0, Number(subtotal));
  if (cleanSubtotal === 0 || cleanSubtotal >= storeConfig.freeDeliveryThreshold) {
    return 0;
  }
  let fee = storeConfig.defaultFee;
  const city = String(cityName || "").trim();
  switch (city) {
    case "غزة":
    case "خان يونس":
      fee = 8;
      break;
    case "رفح":
    case "دير البلح":
      fee = 12;
      break;
    default:
      fee = storeConfig.defaultFee;
      break;
  }
  return Math.round(fee);
}

function updateCartCounter() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) {
    total += cart[i].qty;
  }
  const badges = document.getElementsByClassName("span1");
  for (let j = 0; j < badges.length; j++) {
    badges[j].textContent = String(total);
  }
}

function getCartSubtotal() {
  let sum = 0;
  for (let i = 0; i < cart.length; i++) {
    sum += (cart[i].price * cart[i].qty);
  }
  return sum;
}

function syncCartUI() {
  saveCartToStorage();
  updateCartCounter();
  renderCartDrawer();
  renderCheckoutSummary();
}

function addDishToCart(dishId) {
  let found = null;
  for (let i = 0; i < restaurants.length; i++) {
    for (let j = 0; j < restaurants[i].menu.length; j++) {
      if (restaurants[i].menu[j].id === dishId) {
        found = restaurants[i].menu[j];
      }
    }
  }
  if (!found) return;

  let exists = false;
  for (let k = 0; k < cart.length; k++) {
    if (cart[k].id === found.id) {
      cart[k].qty += 1;
      exists = true;
    }
  }
  if (!exists) {
    cart.push({ id: found.id, name: found.name, price: found.price, qty: 1 });
  }

  syncCartUI();
  showToast(`تمت إضافة "${found.name}" إلى السلة`);
}
window.addDishToCart = addDishToCart;

function changeCartQty(dishId, delta) {
  for (let i = 0; i < cart.length; i++) {
    if (cart[i].id === dishId) {
      cart[i].qty += delta;
      if (cart[i].qty <= 0) {
        const removedName = cart[i].name;
        cart.splice(i, 1);
        showToast(`تمت إزالة "${removedName}" من السلة`);
      }
      break;
    }
  }
  syncCartUI();
}

function clearCart() {
  if (cart.length === 0) return;
  cart = [];
  syncCartUI();
  showToast("تم تفريغ السلة");
}

function renderRestaurantsGrid() {
  const grid = document.getElementById("restaurants-grid");
  if (!grid) return;

  const searchInput = document.getElementById("restaurant-search");
  const sortSelect = document.getElementById("restaurant-sort");
  const query = searchInput ? searchInput.value.trim() : "";
  const sortBy = sortSelect ? sortSelect.value : "rating";

  const list = [];
  for (let i = 0; i < restaurants.length; i++) {
    const r = restaurants[i];
    const matchCat = (selectedCategory === "all" || r.category === selectedCategory);
    const matchQuery = (query === "" || r.name.indexOf(query) !== -1 || r.desc.indexOf(query) !== -1);
    if (matchCat && matchQuery) {
      list.push(r);
    }
  }

  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      let swap = false;
      if (sortBy === "rating" && list[b].rating > list[a].rating) swap = true;
      if (sortBy === "speed" && list[b].deliveryTime < list[a].deliveryTime) swap = true;
      if (swap) {
        const temp = list[a];
        list[a] = list[b];
        list[b] = temp;
      }
    }
  }

  const emptyEl = document.getElementById("restaurants-empty");
  grid.innerHTML = "";
  if (list.length === 0) {
    if (emptyEl) {
      emptyEl.hidden = false;
      emptyEl.style.display = "block";
    }
    return;
  }
  if (emptyEl) {
    emptyEl.hidden = true;
    emptyEl.style.display = "none";
  }

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const card = document.createElement("article");
    card.className = "article1";
    card.innerHTML =
      "<h3>" + item.name + "</h3>" +
      "<p>" + item.desc + "</p>" +
      "<p>★ " + item.rating + " | " + item.deliveryTime + " دقيقة | توصيل: " + item.fee + "</p>" +
      "<button type=\"button\" class=\"btn btn-primary btn-block\" data-restaurant-id=\"" + item.id + "\">عرض القائمة</button>";
    grid.appendChild(card);
  }
}

function openRestaurantMenu(id) {
  const numericId = Number(id);
  selectedRestaurantId = numericId;
  selectedMenuTab = "الكل";

  try {
    localStorage.setItem(SELECTED_RESTAURANT_KEY, String(numericId));
  } catch (_) {}

  if (document.getElementById("menu-view")) {
    renderMenuPage();
    showView("menu-view");
    return;
  }

  window.location.href = `menu.html?restaurant=${numericId}`;
}
window.openRestaurantMenu = openRestaurantMenu;

function renderMenuPage() {
  const menuGrid = document.getElementById("menu-grid");
  if (!menuGrid) return;

  let current = restaurants[0];
  for (let i = 0; i < restaurants.length; i++) {
    if (restaurants[i].id === selectedRestaurantId) {
      current = restaurants[i];
    }
  }

  const nameEl = document.getElementById("restaurant-name");
  const descEl = document.getElementById("restaurant-desc");
  const span2 = document.getElementById("span2");
  const span3 = document.getElementById("span3");
  const span4 = document.getElementById("span4");

  if (nameEl) nameEl.textContent = current.name;
  if (descEl) descEl.textContent = current.desc;
  if (span2) span2.textContent = "★ " + current.rating;
  if (span3) span3.textContent = current.deliveryTime + " دقيقة";
  if (span4) span4.textContent = "رسوم التوصيل: " + current.fee;

  menuGrid.innerHTML = "";
  for (let j = 0; j < current.menu.length; j++) {
    const dish = current.menu[j];
    if (selectedMenuTab === "الكل" || dish.category === selectedMenuTab) {
      const card = document.createElement("article");
      card.className = "article1";
      card.innerHTML =
        "<h3>" + dish.name + "</h3>" +
        "<p>القسم: " + dish.category + "</p>" +
        "<p><strong>" + dish.price + "</strong></p>" +
        "<button type=\"button\" class=\"btn btn-primary\" onclick=\"addDishToCart(" + dish.id + ")\">إضافة للسلة</button>";
      menuGrid.appendChild(card);
    }
  }
}

function renderCartDrawer() {
  const listEl = document.getElementById("cart-items");
  const subtotalEl = document.getElementById("cart-subtotal");
  if (!listEl || !subtotalEl) return;

  listEl.innerHTML = "";
  if (cart.length === 0) {
    listEl.innerHTML = "<li>السلة فارغة</li>";
    subtotalEl.textContent = "0";
    return;
  }

  for (let i = 0; i < cart.length; i++) {
    const item = cart[i];
    const li = document.createElement("li");
    li.style.display = "flex";
    li.style.alignItems = "center";
    li.style.justifyContent = "space-between";
    li.style.gap = "8px";
    li.style.marginBottom = "8px";

    const label = document.createElement("span");
    label.textContent = item.name + " = " + (item.price * item.qty);

    const controls = document.createElement("span");
    controls.style.display = "inline-flex";
    controls.style.alignItems = "center";
    controls.style.gap = "6px";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "btn btn-secondary";
    decBtn.textContent = "-";
    decBtn.onclick = () => changeCartQty(item.id, -1);

    const qtySpan = document.createElement("strong");
    qtySpan.textContent = String(item.qty);

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "btn btn-secondary";
    incBtn.textContent = "+";
    incBtn.onclick = () => changeCartQty(item.id, 1);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-secondary";
    delBtn.textContent = "×";
    delBtn.onclick = () => changeCartQty(item.id, -item.qty);

    controls.appendChild(decBtn);
    controls.appendChild(qtySpan);
    controls.appendChild(incBtn);
    controls.appendChild(delBtn);

    li.appendChild(label);
    li.appendChild(controls);
    listEl.appendChild(li);
  }

  const clearLi = document.createElement("li");
  clearLi.style.marginTop = "8px";
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "btn btn-secondary btn-block";
  clearBtn.textContent = "تفريغ السلة";
  clearBtn.onclick = clearCart;
  clearLi.appendChild(clearBtn);
  listEl.appendChild(clearLi);

  subtotalEl.textContent = String(getCartSubtotal());
}

function renderCheckoutSummary() {
  const listEl = document.getElementById("checkout-items");
  if (!listEl) return;

  const cityInput = document.getElementById("city");
  const subtotal = getCartSubtotal();
  const fee = calculateDeliveryFee(cityInput ? cityInput.value : "", subtotal);

  listEl.innerHTML = "";
  for (let i = 0; i < cart.length; i++) {
    const li = document.createElement("li");
    li.textContent = cart[i].name + " (×" + cart[i].qty + ") - " + (cart[i].price * cart[i].qty);
    listEl.appendChild(li);
  }

  const subtotalEl = document.getElementById("checkout-subtotal");
  const feeEl = document.getElementById("checkout-fee");
  const totalEl = document.getElementById("checkout-total");
  const freeHintEl = document.getElementById("free-delivery-hint");

  if (subtotalEl) subtotalEl.textContent = String(subtotal);
  if (feeEl) feeEl.textContent = String(fee);
  if (totalEl) totalEl.textContent = String(subtotal + fee);

  if (freeHintEl) {
    if (subtotal > 0 && subtotal < storeConfig.freeDeliveryThreshold) {
      const remaining = storeConfig.freeDeliveryThreshold - subtotal;
      freeHintEl.textContent = `أضف ${remaining} للحصول على توصيل مجاني.`;
    } else if (subtotal >= storeConfig.freeDeliveryThreshold) {
      freeHintEl.textContent = "مبروك! حصلت على توصيل مجاني.";
    } else {
      freeHintEl.textContent = "";
    }
  }
}

function initEvents() {
  const restaurantsGrid = document.getElementById("restaurants-grid");
  if (restaurantsGrid) {
    restaurantsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-restaurant-id]");
      if (!btn) return;
      const id = btn.getAttribute("data-restaurant-id");
      if (id) openRestaurantMenu(id);
    });
  }

  const filterBtns = document.getElementsByClassName("button3");
  for (let i = 0; i < filterBtns.length; i++) {
    filterBtns[i].onclick = function () {
      for (let k = 0; k < filterBtns.length; k++) {
        filterBtns[k].className = "button3";
      }
      this.className = "button3 is-active";
      selectedCategory = this.getAttribute("data-category") || "all";
      renderRestaurantsGrid();
    };
  }

  const tabs = document.getElementsByClassName("button2");
  for (let m = 0; m < tabs.length; m++) {
    tabs[m].onclick = function () {
      for (let n = 0; n < tabs.length; n++) {
        tabs[n].className = "button2";
      }
      this.className = "button2 is-active";
      selectedMenuTab = this.textContent.trim();
      renderMenuPage();
    };
  }

  const searchInput = document.getElementById("restaurant-search");
  if (searchInput) {
    searchInput.oninput = renderRestaurantsGrid;
    searchInput.onkeyup = renderRestaurantsGrid;
  }

  const sortSelect = document.getElementById("restaurant-sort");
  if (sortSelect) sortSelect.onchange = renderRestaurantsGrid;

  const resetBtn = document.getElementById("reset-filters");
  if (resetBtn) {
    resetBtn.onclick = function () {
      if (searchInput) searchInput.value = "";
      selectedCategory = "all";
      for (let k = 0; k < filterBtns.length; k++) {
        const cat = filterBtns[k].getAttribute("data-category") || "all";
        filterBtns[k].className = (cat === "all") ? "button3 is-active" : "button3";
      }
      renderRestaurantsGrid();
      showToast("تمت إعادة ضبط الفلاتر");
    };
  }

  const menuToggleBtns = document.getElementsByClassName("button1");
  const navEl = document.querySelector(".nav1");
  for (let i = 0; i < menuToggleBtns.length; i++) {
    menuToggleBtns[i].onclick = function () {
      if (!navEl) return;
      const isOpen = navEl.style.display === "block";
      navEl.style.display = isOpen ? "none" : "block";
    };
  }

  const backToRestaurants = document.getElementById("back-to-restaurants");
  if (backToRestaurants) {
    backToRestaurants.onclick = function () { showView("restaurants-view"); };
  }

  const goToCheckout = document.getElementById("go-to-checkout");
  if (goToCheckout) {
    goToCheckout.onclick = function () {
      renderCheckoutSummary();
      showView("checkout-view");
    };
  }

  const backToMenu = document.getElementById("back-to-menu");
  if (backToMenu) {
    backToMenu.onclick = function () { showView("menu-view"); };
  }

  const cityInput = document.getElementById("city");
  if (cityInput) {
    cityInput.oninput = renderCheckoutSummary;
    cityInput.onchange = renderCheckoutSummary;
  }

  const form = document.getElementById("checkout-form");
  if (form) {
    form.onsubmit = function (e) {
      e.preventDefault();
      if (cart.length === 0) {
        showToast("أضف طبقاً واحداً على الأقل قبل تأكيد الطلب.");
        return;
      }
      const orderId = "LQ-" + Math.floor(Math.random() * 900000 + 100000);
      const orderIdEl = document.getElementById("order-id");
      const confirmationEl = document.getElementById("order-confirmation");

      if (orderIdEl) orderIdEl.textContent = orderId;
      form.style.display = "none";
      if (confirmationEl) {
        confirmationEl.hidden = false;
        confirmationEl.removeAttribute("hidden");
        confirmationEl.style.display = "block";
      }

      cart = [];
      syncCartUI();
      showToast("تم تأكيد طلبك برقم " + orderId);
    };
  }

  const navMenuLink = document.getElementById("nav-menu-link");
  if (navMenuLink) {
    navMenuLink.onclick = function (e) {
      if (document.getElementById("menu-view")) {
        e.preventDefault();
        renderMenuPage();
        showView("menu-view");
      }
    };
  }
}

function initApp() {
  selectedRestaurantId = getInitialRestaurantId();
  initEvents();
  renderRestaurantsGrid();
  renderMenuPage();
  renderCartDrawer();
  renderCheckoutSummary();
  updateCartCounter();

  if (document.getElementById("restaurants-view") || document.getElementById("menu-view") || document.getElementById("checkout-view")) {
    if (window.location.hash === "#menu" && document.getElementById("menu-view")) {
      showView("menu-view");
    } else if (document.getElementById("restaurants-view")) {
      showView("restaurants-view");
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
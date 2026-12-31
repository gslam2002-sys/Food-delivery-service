var storeConfig = {
  storeName: "لقمة سريعة",
  defaultFee: 10,
  freeDeliveryThreshold: 100
};

var restaurants = [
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

var cart = [];
var selectedRestaurantId = 1;
var selectedCategory = "all";
var selectedMenuTab = "الكل";

function showView(viewId) {
  var views = ["restaurants-view", "menu-view", "checkout-view"];
  for (var i = 0; i < views.length; i++) {
    var el = document.getElementById(views[i]);
    if (el) {
      el.style.display = (views[i] === viewId) ? "block" : "none";
    }
  }
}

function calculateDeliveryFee(cityName, subtotal) {
  var cleanSubtotal = isNaN(subtotal) ? 0 : Math.max(0, Number(subtotal));
  if (cleanSubtotal === 0 || cleanSubtotal >= storeConfig.freeDeliveryThreshold) {
    return 0;
  }
  var fee = storeConfig.defaultFee;
  var city = String(cityName || "").trim();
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
  var total = 0;
  for (var i = 0; i < cart.length; i++) {
    total = total + cart[i].qty;
  }
  var badges = document.getElementsByClassName("span1");
  for (var j = 0; j < badges.length; j++) {
    badges[j].textContent = String(total);
  }
}

function getCartSubtotal() {
  var sum = 0;
  for (var i = 0; i < cart.length; i++) {
    sum = sum + (cart[i].price * cart[i].qty);
  }
  return sum;
}

function addDishToCart(dishId) {
  var found = null;
  for (var i = 0; i < restaurants.length; i++) {
    for (var j = 0; j < restaurants[i].menu.length; j++) {
      if (restaurants[i].menu[j].id === dishId) {
        found = restaurants[i].menu[j];
      }
    }
  }
  if (!found) return;

  var exists = false;
  for (var k = 0; k < cart.length; k++) {
    if (cart[k].id === found.id) {
      cart[k].qty = cart[k].qty + 1;
      exists = true;
    }
  }
  if (!exists) {
    cart.push({ id: found.id, name: found.name, price: found.price, qty: 1 });
  }

  updateCartCounter();
  renderCartDrawer();
  renderCheckoutSummary();
}

function renderRestaurantsGrid() {
  var grid = document.getElementById("restaurants-grid");
  if (!grid) return;

  var searchInput = document.getElementById("restaurant-search");
  var sortSelect = document.getElementById("restaurant-sort");
  var query = searchInput ? searchInput.value.trim() : "";
  var sortBy = sortSelect ? sortSelect.value : "rating";

  var list = [];
  for (var i = 0; i < restaurants.length; i++) {
    var r = restaurants[i];
    var matchCat = (selectedCategory === "all" || r.category === selectedCategory);
    var matchQuery = (query === "" || r.name.indexOf(query) !== -1 || r.desc.indexOf(query) !== -1);
    if (matchCat && matchQuery) {
      list.push(r);
    }
  }

  for (var a = 0; a < list.length; a++) {
    for (var b = a + 1; b < list.length; b++) {
      var swap = false;
      if (sortBy === "rating" && list[b].rating > list[a].rating) swap = true;
      if (sortBy === "speed" && list[b].deliveryTime < list[a].deliveryTime) swap = true;
      if (swap) {
        var temp = list[a];
        list[a] = list[b];
        list[b] = temp;
      }
    }
  }

  var emptyEl = document.getElementById("restaurants-empty");
  grid.innerHTML = "";
  if (list.length === 0) {
    if (emptyEl) emptyEl.style.display = "block";
    return;
  }
  if (emptyEl) emptyEl.style.display = "none";

  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    var card = document.createElement("article");
    card.className = "article1";
    card.innerHTML =
      "<h3>" + item.name + "</h3>" +
      "<p>" + item.desc + "</p>" +
      "<p>★ " + item.rating + " | " + item.deliveryTime + " دقيقة | توصيل: " + item.fee + "</p>" +
      "<button type=\"button\" class=\"btn btn-primary btn-block\" onclick=\"openRestaurantMenu(" + item.id + ")\">عرض القائمة</button>";
    grid.appendChild(card);
  }
}

function openRestaurantMenu(id) {
  selectedRestaurantId = id;
  selectedMenuTab = "الكل";
  renderMenuPage();
  showView("menu-view");
}

function renderMenuPage() {
  var menuGrid = document.getElementById("menu-grid");
  if (!menuGrid) return;

  var current = restaurants[0];
  for (var i = 0; i < restaurants.length; i++) {
    if (restaurants[i].id === selectedRestaurantId) {
      current = restaurants[i];
    }
  }

  document.getElementById("restaurant-name").textContent = current.name;
  document.getElementById("restaurant-desc").textContent = current.desc;
  document.getElementById("span2").textContent = "★ " + current.rating;
  document.getElementById("span3").textContent = current.deliveryTime + " دقيقة";
  document.getElementById("span4").textContent = "رسوم التوصيل: " + current.fee;

  menuGrid.innerHTML = "";
  for (var j = 0; j < current.menu.length; j++) {
    var dish = current.menu[j];
    if (selectedMenuTab === "الكل" || dish.category === selectedMenuTab) {
      var card = document.createElement("article");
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
  var listEl = document.getElementById("cart-items");
  var subtotalEl = document.getElementById("cart-subtotal");
  if (!listEl || !subtotalEl) return;

  listEl.innerHTML = "";
  if (cart.length === 0) {
    listEl.innerHTML = "<li>السلة فارغة</li>";
    subtotalEl.textContent = "0";
    return;
  }

  for (var i = 0; i < cart.length; i++) {
    var li = document.createElement("li");
    li.textContent = cart[i].name + " × " + cart[i].qty + " = " + (cart[i].price * cart[i].qty);
    listEl.appendChild(li);
  }
  subtotalEl.textContent = String(getCartSubtotal());
}

function renderCheckoutSummary() {
  var listEl = document.getElementById("checkout-items");
  if (!listEl) return;

  var cityInput = document.getElementById("city");
  var subtotal = getCartSubtotal();
  var fee = calculateDeliveryFee(cityInput ? cityInput.value : "", subtotal);

  listEl.innerHTML = "";
  for (var i = 0; i < cart.length; i++) {
    var li = document.createElement("li");
    li.textContent = cart[i].name + " (×" + cart[i].qty + ") - " + (cart[i].price * cart[i].qty);
    listEl.appendChild(li);
  }

  document.getElementById("checkout-subtotal").textContent = String(subtotal);
  document.getElementById("checkout-fee").textContent = String(fee);
  document.getElementById("checkout-total").textContent = String(subtotal + fee);
}

function initEvents() {
  var filterBtns = document.getElementsByClassName("button3");
  for (var i = 0; i < filterBtns.length; i++) {
    filterBtns[i].onclick = function () {
      for (var k = 0; k < filterBtns.length; k++) {
        filterBtns[k].className = "button3";
      }
      this.className = "button3 is-active";
      selectedCategory = this.getAttribute("data-category") || "all";
      renderRestaurantsGrid();
    };
  }

  var tabs = document.getElementsByClassName("button2");
  for (var m = 0; m < tabs.length; m++) {
    tabs[m].onclick = function () {
      for (var n = 0; n < tabs.length; n++) {
        tabs[n].className = "button2";
      }
      this.className = "button2 is-active";
      selectedMenuTab = this.textContent.trim();
      renderMenuPage();
    };
  }

  var searchInput = document.getElementById("restaurant-search");
  if (searchInput) searchInput.onkeyup = renderRestaurantsGrid;

  var sortSelect = document.getElementById("restaurant-sort");
  if (sortSelect) sortSelect.onchange = renderRestaurantsGrid;

  var resetBtn = document.getElementById("reset-filters");
  if (resetBtn) {
    resetBtn.onclick = function () {
      if (searchInput) searchInput.value = "";
      selectedCategory = "all";
      renderRestaurantsGrid();
    };
  }

  var backToRestaurants = document.getElementById("back-to-restaurants");
  if (backToRestaurants) {
    backToRestaurants.onclick = function () { showView("restaurants-view"); };
  }

  var goToCheckout = document.getElementById("go-to-checkout");
  if (goToCheckout) {
    goToCheckout.onclick = function () {
      renderCheckoutSummary();
      showView("checkout-view");
    };
  }

  var backToMenu = document.getElementById("back-to-menu");
  if (backToMenu) {
    backToMenu.onclick = function () { showView("menu-view"); };
  }

  var cityInput = document.getElementById("city");
  if (cityInput) cityInput.onchange = renderCheckoutSummary;

  var form = document.getElementById("checkout-form");
  if (form) {
    form.onsubmit = function (e) {
      e.preventDefault();
      if (cart.length === 0) {
        alert("أضف طبقاً واحداً على الأقل قبل تأكيد الطلب.");
        return;
      }
      document.getElementById("order-id").textContent = "LQ-" + Math.floor(Math.random() * 900000 + 100000);
      form.style.display = "none";
      document.getElementById("order-confirmation").style.display = "block";
      cart = [];
      updateCartCounter();
      renderCartDrawer();
      renderCheckoutSummary();
    };
  }
  var navMenuLink = document.getElementById("nav-menu-link");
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

window.onload = function () {
  initEvents();
  renderRestaurantsGrid();
  renderMenuPage();
  renderCartDrawer();
  renderCheckoutSummary();
  updateCartCounter();

  if (window.location.hash === "#menu" && document.getElementById("menu-view")) {
    showView("menu-view");
  } else {
    showView("restaurants-view");
  }
};
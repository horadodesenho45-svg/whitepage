const products = {
  "jbl-tune-520bt": { name: "Fone JBL Tune 520BT", price: 279.00, stock: 10 },
  "logitech-m170": { name: "Mouse sem fio Logitech M170", price: 69.90, stock: 10 },
  "samsung-adapter": { name: "Carregador Samsung USB-C 25 W", price: 261.70, stock: 10 }
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const grid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#search-input");
const filterButtons = [...document.querySelectorAll(".filter-button")];
const cards = [...document.querySelectorAll(".product-card")];
const cartDrawer = document.querySelector("#cart-drawer");
const backdrop = document.querySelector("#drawer-backdrop");
const cartItems = document.querySelector("#cart-items");
const cartEmpty = document.querySelector("#cart-empty");
const drawerFooter = document.querySelector("#drawer-footer");
const announcer = document.querySelector("#announcer");
let selectedCategory = "todos";
let cart = readCart();

function readCart() {
  let storedCart;
  try {
    storedCart = localStorage.getItem("orbe-demo-cart");
  } catch (error) {
    console.warn("Could not read the demo cart from local storage.", error);
    announcer.textContent = "Não foi possível restaurar a sacola salva neste navegador.";
    return {};
  }

  if (!storedCart) return {};

  let saved;
  try {
    saved = JSON.parse(storedCart);
  } catch (error) {
    console.warn("The saved demo cart contains invalid JSON.", error);
    announcer.textContent = "A sacola salva estava inválida e foi descartada.";
    return {};
  }

  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    console.warn("The saved demo cart has an invalid structure.");
    announcer.textContent = "A sacola salva estava inválida e foi descartada.";
    return {};
  }

  const validEntries = Object.entries(saved).filter(([id, quantity]) =>
    Object.hasOwn(products, id) && Number.isInteger(quantity) && quantity > 0 && quantity < 100
  );
  if (validEntries.length !== Object.keys(saved).length) {
    console.warn("Invalid items in the saved demo cart were discarded.");
    announcer.textContent = "Alguns itens inválidos da sacola salva foram descartados.";
  }
  const adjustedEntries = validEntries.map(([id, quantity]) => [id, Math.min(quantity, products[id].stock)]);
  if (adjustedEntries.some(([id, quantity]) => quantity !== saved[id])) {
    console.warn("Saved cart quantities exceeded the displayed stock and were adjusted.");
    announcer.textContent = "Algumas quantidades da sacola foram ajustadas ao estoque informado.";
  }
  return Object.fromEntries(adjustedEntries);
}

function saveCart() {
  try {
    localStorage.setItem("orbe-demo-cart", JSON.stringify(cart));
  } catch (error) {
    console.warn("Could not save the demo cart to local storage.", error);
    announcer.textContent = "A sacola só ficará salva enquanto esta página estiver aberta.";
  }
}

function applyFilters() {
  const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
  let visible = 0;

  cards.forEach((card) => {
    const matchesCategory = selectedCategory === "todos" || card.dataset.category === selectedCategory;
    const matchesSearch = card.dataset.name.includes(query);
    const show = matchesCategory && matchesSearch;
    card.hidden = !show;
    if (show) visible += 1;
  });

  document.querySelector("#results-count").textContent = `${String(visible).padStart(2, "0")} ${visible === 1 ? "produto" : "produtos"}`;
  document.querySelector("#empty-state").hidden = visible !== 0;
}

function renderCart() {
  const entries = Object.entries(cart);
  const quantity = entries.reduce((sum, [, count]) => sum + count, 0);
  const pricesConfigured = entries.every(([id]) => Number.isFinite(products[id].price));
  const total = pricesConfigured
    ? entries.reduce((sum, [id, count]) => sum + products[id].price * count, 0)
    : null;

  document.querySelector("#cart-count").textContent = quantity;
  document.querySelector("#cart-open").setAttribute("aria-label", `Abrir sacola, ${quantity} ${quantity === 1 ? "item" : "itens"}`);
  document.querySelector("#drawer-item-count").textContent = `(${quantity})`;
  cartItems.replaceChildren();
  cartEmpty.hidden = quantity > 0;
  drawerFooter.hidden = quantity === 0;
  document.querySelector("#cart-subtotal").textContent = total === null ? "A definir" : currency.format(total);
  grid.querySelectorAll("[data-add]").forEach((button) => {
    const id = button.dataset.add;
    button.disabled = (cart[id] || 0) >= products[id].stock;
  });

  entries.forEach(([id, count]) => {
    const product = products[id];
    const row = document.createElement("article");
    row.className = "cart-line";

    const thumb = document.createElement("div");
    thumb.className = "cart-thumb";
    thumb.setAttribute("aria-hidden", "true");
    thumb.textContent = "o";

    const info = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = product.name;
    const price = document.createElement("p");
    price.className = "cart-line-price";
    price.textContent = product.price === null ? "Preço em R$ a definir" : `${currency.format(product.price)} cada`;
    const controls = document.createElement("div");
    controls.className = "quantity-control";

    const decrease = makeQuantityButton("−", `Diminuir quantidade de ${product.name}`, id, -1);
    const amount = document.createElement("span");
    amount.textContent = count;
    const increase = makeQuantityButton("+", `Aumentar quantidade de ${product.name}`, id, 1);
    increase.disabled = count >= product.stock;
    controls.append(decrease, amount, increase);
    info.append(name, price, controls);

    const lineTotal = document.createElement("span");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = product.price === null ? "A definir" : currency.format(product.price * count);
    row.append(thumb, info, lineTotal);
    cartItems.append(row);
  });
}

function makeQuantityButton(label, accessibleName, id, change) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", accessibleName);
  button.addEventListener("click", () => changeQuantity(id, change));
  return button;
}

function changeQuantity(id, change) {
  const next = (cart[id] || 0) + change;
  if (next > products[id].stock) {
    announcer.textContent = `Limite de ${products[id].stock} unidades para ${products[id].name}.`;
    return false;
  }
  if (next <= 0) {
    delete cart[id];
  } else {
    cart[id] = next;
  }
  saveCart();
  renderCart();
  return true;
}

function setDrawerOpen(open) {
  cartDrawer.classList.toggle("is-open", open);
  cartDrawer.setAttribute("aria-hidden", String(!open));
  backdrop.hidden = !open;
  document.body.classList.toggle("drawer-open", open);

  if (open) {
    document.querySelector("#cart-close").focus();
  } else {
    document.querySelector("#cart-open").focus();
  }
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedCategory = button.dataset.filter;
    filterButtons.forEach((filter) => {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    applyFilters();
  });
});

searchInput.addEventListener("input", applyFilters);

grid.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  if (!addButton) return;

  const id = addButton.dataset.add;
  if (!Object.hasOwn(products, id)) return;
  if (changeQuantity(id, 1)) {
    announcer.textContent = `${products[id].name} adicionado à sacola.`;
  }
});

document.querySelector("#cart-open").addEventListener("click", () => setDrawerOpen(true));
document.querySelector("#cart-close").addEventListener("click", () => setDrawerOpen(false));
document.querySelector("#continue-shopping").addEventListener("click", () => setDrawerOpen(false));
backdrop.addEventListener("click", () => setDrawerOpen(false));
document.addEventListener("keydown", (event) => {
  if (cartDrawer.getAttribute("aria-hidden") !== "false") return;

  if (event.key === "Escape") {
    setDrawerOpen(false);
    return;
  }

  if (event.key === "Tab") {
    const focusable = [...cartDrawer.querySelectorAll("button:not([disabled]), a[href], input:not([disabled])")]
      .filter((element) => element.getClientRects().length > 0);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

renderCart();
applyFilters();

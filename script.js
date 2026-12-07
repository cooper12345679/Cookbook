// Preset recipes stored as an array of objects (base quantities are per 1 serving)
const recipes = [
  {
    id: "seasoned-chicken",
    name: "Seasoned Chicken",
    ingredients: [
      { name: "Chicken breast", baseAmount: 0.5, unit: "lb", have: true },
      { name: "Black pepper", baseAmount: 0.25, unit: "tsp", have: true },
      { name: "Salt", baseAmount: 0.25, unit: "tsp", have: false },
      { name: "BBQ sauce", baseAmount: 1, unit: "tbsp", have: false }
    ]
  },
  {
    id: "oats-bowl",
    name: "Oats & Peanut Butter Bowl",
    ingredients: [
      { name: "Rolled oats", baseAmount: 0.5, unit: "cup", have: true },
      { name: "Peanut butter", baseAmount: 1, unit: "tbsp", have: false },
      { name: "Milk", baseAmount: 0.5, unit: "cup", have: false }
    ]
  },
  {
    id: "garlic-pasta",
    name: "Simple Garlic Butter Pasta",
    ingredients: [
      { name: "Dry pasta", baseAmount: 2, unit: "item", have: true },
      { name: "Butter", baseAmount: 1, unit: "tbsp", have: true },
      { name: "Parmesan cheese", baseAmount: 2, unit: "tbsp", have: false }
    ]
  }
];

// Ratio lookup table (per 1 serving) for searched seasonings/add-ons
const ratioLookup = {
  "cajun": { name: "Cajun seasoning", baseAmount: 0.5, unit: "tsp" },
  "cajun seasoning": { name: "Cajun seasoning", baseAmount: 0.5, unit: "tsp" },
  "garlic powder": { name: "Garlic powder", baseAmount: 0.25, unit: "tsp" },
  "paprika": { name: "Smoked paprika", baseAmount: 0.25, unit: "tsp" },
  "olive oil": { name: "Olive oil", baseAmount: 0.5, unit: "tbsp" },
  "honey": { name: "Honey", baseAmount: 0.5, unit: "tbsp" },
  "lemon juice": { name: "Lemon juice", baseAmount: 0.5, unit: "tbsp" }
};

// Initial sample review
const comments = [
  {
    author: "Alex",
    text: "Added Cajun seasoning to the chicken and scaled up to 4 servings—turned out great!",
    photoUrl: ""
  }
];

// Application state
let currentRecipeIndex = 0;
let servings = 2;
let activeFilter = "all";
let uploadedPrepPhotoUrl = "";

// DOM references
const recipeSelect = document.getElementById("recipe-select");
const servingInput = document.getElementById("serving-input");
const ingredientListEl = document.getElementById("ingredient-list");
const summaryBarEl = document.getElementById("summary-bar");
const ratioFeedbackEl = document.getElementById("ratio-feedback");
const shareStatusEl = document.getElementById("share-status");
const portionReportEl = document.getElementById("portion-report");
const commentsListEl = document.getElementById("comments-list");

// FUNCTION WITH RETURN VALUE: scales a base amount by current servings
function calculateScaledAmount(baseAmount, servingCount) {
  const scaled = baseAmount * servingCount;
  return Number.isInteger(scaled) ? scaled : Number(scaled.toFixed(2));
}

// FUNCTION WITH RETURN VALUE: formats recipe text for sharing
function formatRecipeForShare() {
  const recipe = recipes[currentRecipeIndex];
  const lines = [`${recipe.name} (${servings} servings):`];

  recipe.ingredients.forEach((item) => {
    const qty = calculateScaledAmount(item.baseAmount, servings);
    const status = item.have ? "[Have]" : "[Need]";
    lines.push(`- ${qty} ${item.unit} ${item.name} ${status}`);
  });

  return lines.join("\n");
}

// FUNCTION WITHOUT RETURN VALUE: populates the recipe dropdown
function populateRecipeDropdown() {
  recipeSelect.innerHTML = "";
  recipes.forEach((recipe, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = recipe.name;
    recipeSelect.appendChild(option);
  });
}

// FUNCTION WITHOUT RETURN VALUE: renders the filtered ingredient list and summary
function renderIngredients() {
  const recipe = recipes[currentRecipeIndex];
  ingredientListEl.innerHTML = "";

  const filteredItems = recipe.ingredients.filter((item) => {
    if (activeFilter === "have") return item.have;
    if (activeFilter === "missing") return !item.have;
    return true;
  });

  filteredItems.forEach((item) => {
    const originalIndex = recipe.ingredients.indexOf(item);
    const scaledQty = calculateScaledAmount(item.baseAmount, servings);

    const li = document.createElement("li");
    li.className = `checklist-item ${item.have ? "have" : ""}`;

    const leftDiv = document.createElement("div");
    leftDiv.className = "item-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.have;
    checkbox.addEventListener("change", () => {
      recipe.ingredients[originalIndex].have = checkbox.checked;
      renderIngredients();
    });

    const labelSpan = document.createElement("span");
    labelSpan.textContent = `${scaledQty} ${item.unit} ${item.name}`;

    const badge = document.createElement("span");
    badge.className = `badge ${item.have ? "ready" : ""}`;
    badge.textContent = item.have ? "Have" : "Need";

    leftDiv.append(checkbox, labelSpan, badge);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      recipe.ingredients.splice(originalIndex, 1);
      renderIngredients();
    });

    li.append(leftDiv, removeBtn);
    ingredientListEl.appendChild(li);
  });

  // Update summary bar
  const totalCount = recipe.ingredients.length;
  const readyCount = recipe.ingredients.filter((item) => item.have).length;
  summaryBarEl.textContent = `${readyCount} of ${totalCount} ready | Servings: ${servings}`;
}

// FUNCTION WITHOUT RETURN VALUE: renders user reviews/comments
function renderComments() {
  commentsListEl.innerHTML = "";
  comments.forEach((entry) => {
    const div = document.createElement("div");
    div.className = "comment-card";

    const author = entry.author.trim() ? entry.author : "Anonymous Cook";
    const textP = document.createElement("p");
    textP.innerHTML = `<strong>${author}:</strong> ${entry.text}`;
    div.appendChild(textP);

    if (entry.photoUrl) {
      const img = document.createElement("img");
      img.src = entry.photoUrl;
      img.alt = "User dish photo";
      div.appendChild(img);
    }

    commentsListEl.appendChild(div);
  });
}

// Add or look up ingredient ratio
document.getElementById("add-ingredient-btn").addEventListener("click", () => {
  const searchInput = document.getElementById("ingredient-search");
  const amountInput = document.getElementById("ingredient-amount");
  const unitSelect = document.getElementById("ingredient-unit");

  const rawName = searchInput.value.trim();
  if (!rawName) {
    ratioFeedbackEl.textContent = "Please enter an ingredient name first.";
    return;
  }

  const lookupKey = rawName.toLowerCase();
  const matchedRatio = ratioLookup[lookupKey];
  const recipe = recipes[currentRecipeIndex];

  let itemName = rawName;
  let baseAmount = parseFloat(amountInput.value);
  let unit = unitSelect.value;

  if (matchedRatio) {
    itemName = matchedRatio.name;
    baseAmount = !isNaN(baseAmount) && baseAmount > 0 ? baseAmount / servings : matchedRatio.baseAmount;
    unit = matchedRatio.unit;
    const totalForServings = calculateScaledAmount(baseAmount, servings);
    ratioFeedbackEl.textContent = `Ratio found for ${itemName}: ${matchedRatio.baseAmount} ${unit}/serving -> Added ${totalForServings} ${unit} for ${servings} servings.`;
  } else {
    if (isNaN(baseAmount) || baseAmount <= 0) {
      baseAmount = 0.5;
    } else {
      baseAmount = baseAmount / servings;
    }
    const totalForServings = calculateScaledAmount(baseAmount, servings);
    ratioFeedbackEl.textContent = `Added custom ingredient: ${totalForServings} ${unit} ${itemName} for ${servings} servings.`;
  }

  // Update existing ingredient if already in recipe, otherwise push new item
  const existing = recipe.ingredients.find(
    (item) => item.name.toLowerCase() === itemName.toLowerCase()
  );

  if (existing) {
    existing.baseAmount = baseAmount;
    existing.unit = unit;
  } else {
    recipe.ingredients.push({
      name: itemName,
      baseAmount: baseAmount,
      unit: unit,
      have: false
    });
  }

  searchInput.value = "";
  amountInput.value = "";
  renderIngredients();
});

// Photo preview & simulated portion check analysis
document.getElementById("prep-photo-input").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  uploadedPrepPhotoUrl = URL.createObjectURL(file);
  const previewImg = document.getElementById("prep-photo-preview");
  previewImg.src = uploadedPrepPhotoUrl;
  document.getElementById("prep-preview-container").classList.remove("hidden");
});

document.getElementById("run-check-btn").addEventListener("click", () => {
  if (!uploadedPrepPhotoUrl) {
    portionReportEl.innerHTML = "<strong>Please take or upload a photo first</strong> so the checker can review your ingredients.";
    return;
  }

  const recipe = recipes[currentRecipeIndex];
  const missingItems = recipe.ingredients.filter((item) => !item.have);
  const readyItems = recipe.ingredients.filter((item) => item.have);

  if (missingItems.length === 0) {
    portionReportEl.innerHTML = `<strong>Portion Check Complete (${servings} servings):</strong> All ${readyItems.length} ingredients are accounted for and scaled properly!`;
  } else {
    const missingText = missingItems
      .map((item) => `${calculateScaledAmount(item.baseAmount, servings)} ${item.unit} ${item.name}`)
      .join(", ");
    portionReportEl.innerHTML = `
      <strong>Portion & Ingredient Check (${servings} servings):</strong><br>
      - Confirmed on hand: ${readyItems.length} item(s).<br>
      - Still missing / needs to be added: <strong>${missingText}</strong>.<br>
      - Tip: Check items off below as you place them on the table to update your portion status.
    `;
  }
});

// Recipe dropdown & serving controls
recipeSelect.addEventListener("change", () => {
  currentRecipeIndex = Number(recipeSelect.value);
  ratioFeedbackEl.textContent = "";
  renderIngredients();
});

document.getElementById("decrease-servings").addEventListener("click", () => {
  if (servings > 1) {
    servings--;
    servingInput.value = servings;
    renderIngredients();
  }
});

document.getElementById("increase-servings").addEventListener("click", () => {
  servings++;
  servingInput.value = servings;
  renderIngredients();
});

servingInput.addEventListener("input", () => {
  const val = parseInt(servingInput.value, 10);
  if (!isNaN(val) && val >= 1) {
    servings = val;
    renderIngredients();
  }
});

// Filter buttons
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderIngredients();
  });
});

// Copy recipe & share link buttons
document.getElementById("copy-recipe-btn").addEventListener("click", () => {
  const formatted = formatRecipeForShare();
  navigator.clipboard.writeText(formatted).then(() => {
    shareStatusEl.textContent = "Scaled recipe copied to clipboard!";
  });
});

document.getElementById("share-link-btn").addEventListener("click", () => {
  const recipeId = recipes[currentRecipeIndex].id;
  const shareUrl = `${window.location.origin}${window.location.pathname}?recipe=${recipeId}&servings=${servings}`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    shareStatusEl.textContent = `Share link copied: ${shareUrl}`;
  });
});

// Comment form submission
document.getElementById("comment-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const author = document.getElementById("comment-author").value;
  const text = document.getElementById("comment-text").value;
  const photoFile = document.getElementById("comment-photo").files[0];

  const photoUrl = photoFile ? URL.createObjectURL(photoFile) : "";
  comments.unshift({ author, text, photoUrl });

  event.target.reset();
  renderComments();
});

// Load recipe/servings from URL query parameters if opened from a shared link
function loadFromUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const recipeParam = params.get("recipe");
  const servingsParam = parseInt(params.get("servings"), 10);

  if (recipeParam) {
    const foundIndex = recipes.findIndex((r) => r.id === recipeParam);
    if (foundIndex !== -1) {
      currentRecipeIndex = foundIndex;
      recipeSelect.value = foundIndex;
    }
  }

  if (!isNaN(servingsParam) && servingsParam >= 1) {
    servings = servingsParam;
    servingInput.value = servings;
  }
}

// Initialize app
populateRecipeDropdown();
loadFromUrlParams();
renderIngredients();
renderComments();
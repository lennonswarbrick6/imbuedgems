(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const CORE_RULES = {
    might: { name: "Soul Core of Might", colors: ["r"], short: "Might · Strength", color: "red" },
    finesse: { name: "Soul Core of Finesse", colors: ["g"], short: "Finesse · Dexterity", color: "green" },
    intellect: { name: "Soul Core of Intellect", colors: ["b"], short: "Intellect · Intelligence", color: "blue" },
    instability: { name: "Soul Core of Instability", colors: ["r", "g", "b"], short: "Instability · Any attribute", color: "violet" }
  };
  const COLOR_NAMES = { r: "Strength", g: "Dexterity", b: "Intelligence" };

  let skills = [];
  let normalSupports = [];
  let levelRules = {};
  let currentSkill = null;
  let currentPool = [];
  let selectedIds = new Set();
  let currentCore = "might";

  function getSkillName(gem) {
    return gem.active_skill?.display_name || gem.base_item?.display_name || gem.name || gem.id;
  }

  function getSupportName(gem) {
    return gem.name || gem.base_item?.display_name || gem.display_name || gem.id;
  }

  function isEligibleSkill(gem) {
    if (!gem || !gem.active_skill || gem.is_support) return false;
    const id = String(gem.id || "");
    const name = getSkillName(gem);
    const tags = Array.isArray(gem.tags) ? gem.tags : [];
    const release = gem.release_state || gem.base_item?.release_state;
    if (release !== "released") return false;
    if (gem.is_vaal || /^vaal/i.test(id) || tags.some((tag) => String(tag).toLowerCase() === "vaal")) return false;
    if (/royale/i.test(id) || /^\[(unused|dnt)\]/i.test(name)) return false;
    if (gem.base_item?.max_level && Number(gem.base_item.max_level) < 20) return false;
    return Array.isArray(gem.active_skill.types);
  }

  function isEligibleNormalSupport(gem) {
    if (!gem || !gem.support_gem || gem.has_gem_item === false) return false;
    const id = String(gem.id || "");
    const name = getSupportName(gem);
    const release = gem.release_state || gem.base_item?.release_state;
    if (release !== "released") return false;
    if (!["r", "g", "b"].includes(gem.colour)) return false;
    if (/royale|awakened|exceptional/i.test(id + " " + name)) return false;
    if (/^\[(unused|dnt)\]/i.test(name)) return false;
    const isAllowedGreater = /^(Greater Multiple Projectiles|Greater Volley) Support$/i.test(name);
    if (/greater/i.test(id + " " + name) && !isAllowedGreater) return false;
    if (gem.eligibility && gem.eligibility.include === false) return false;
    return true;
  }

  function evaluateTypeExpression(expression, types) {
    if (!Array.isArray(expression) || expression.length === 0) return true;
    const stack = [];
    for (const token of expression) {
      if (token === "AND" || token === "OR") {
        if (stack.length < 2) return null;
        const right = stack.pop();
        const left = stack.pop();
        stack.push(token === "AND" ? left && right : left || right);
      } else if (token === "NOT") {
        if (stack.length < 1) return null;
        stack.push(!stack.pop());
      } else {
        stack.push(types.has(token));
      }
    }
    if (stack.length === 0) return null;
    return stack.length === 1 ? stack[0] : stack.some(Boolean);
  }

  function hasAnyWeapon(skillWeapons, allowedWeapons) {
    return allowedWeapons.some((weapon) => skillWeapons.has(weapon));
  }

  function isCompatible(skill, support) {
    const active = skill.active_skill || {};
    const rules = support.support_gem || {};
    const ownTypes = new Set(active.types || []);
    const allTypes = new Set([...(active.types || []), ...(active.minion_types || [])]);
    const allowed = rules.allowed_types || [];
    const excluded = rules.excluded_types || [];

    if (allowed.length && evaluateTypeExpression(allowed, allTypes) !== true) return false;
    if (excluded.length && evaluateTypeExpression(excluded, allTypes) !== false) return false;

    const statIds = new Set((support.static?.stats || []).map((stat) => stat && stat.id).filter(Boolean));
    if (statIds.has("disable_skill_if_melee_attack") && ownTypes.has("Melee")) return false;

    const skillWeapons = new Set(active.weapon_restrictions || []);
    if (statIds.has("disable_skill_if_weapon_not_bow") && !hasAnyWeapon(skillWeapons, ["Bow"])) return false;
    if (statIds.has("supported_skill_can_only_use_axe_and_sword") &&
        !hasAnyWeapon(skillWeapons, ["One Hand Axe", "Two Hand Axe", "One Hand Sword", "Thrusting One Hand Sword", "Two Hand Sword"])) return false;
    if (statIds.has("supported_skill_can_only_use_axe_mace_and_staff") &&
        !hasAnyWeapon(skillWeapons, ["One Hand Axe", "Two Hand Axe", "One Hand Mace", "Two Hand Mace", "Staff", "Warstaff"])) return false;
    if (statIds.has("supported_skill_can_only_use_mace_and_staff") &&
        !hasAnyWeapon(skillWeapons, ["One Hand Mace", "Two Hand Mace", "Staff", "Warstaff"])) return false;
    if (statIds.has("supported_skill_can_only_use_dagger_and_claw") &&
        !hasAnyWeapon(skillWeapons, ["Claw", "Dagger", "Rune Dagger"])) return false;
    if (statIds.has("supported_skill_can_only_use_wand") &&
        !hasAnyWeapon(skillWeapons, ["Wand"])) return false;

    const skillRequirement = levelRules.skill_level_20_required_level?.[skill.id];
    const supportCap = levelRules.support_level_1_max_skill_required_level?.[support.id];
    if (Number.isFinite(skillRequirement) && Number.isFinite(supportCap) && skillRequirement > supportCap) return false;

    return true;
  }

  function skillLabel(skill) {
    const name = getSkillName(skill);
    if (skill.discriminator === "alt_x") return name + " (Transfigured X)";
    if (skill.discriminator === "alt_y") return name + " (Transfigured Y)";
    return name;
  }

  function renderSkillOptions() {
    const select = $("skillSelect");
    const query = $("skillSearch").value.trim().toLowerCase();
    const matches = skills.filter((skill) => skillLabel(skill).toLowerCase().includes(query));
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = matches.length ? "Choose a skill gem…" : "No matching skills";
    select.append(placeholder);

    if (currentSkill && !matches.some((skill) => skill.id === currentSkill.id)) {
      const currentOption = document.createElement("option");
      currentOption.value = currentSkill.id;
      currentOption.textContent = skillLabel(currentSkill);
      select.append(currentOption);
    }

    for (const skill of matches) {
      const option = document.createElement("option");
      option.value = skill.id;
      option.textContent = skillLabel(skill);
      select.append(option);
    }

    select.value = currentSkill ? currentSkill.id : "";
  }

  function clearSelection() {
    selectedIds = new Set();
  }

  function chooseSkill() {
    const id = $("skillSelect").value;
    currentSkill = skills.find((skill) => skill.id === id) || null;
    clearSelection();
    buildPool();
  }

  function buildPool() {
    if (!currentSkill) {
      currentPool = [];
      $("poolSummary").textContent = "Choose a skill to see its eligible support pool.";
      $("skillDetails").textContent = "";
      renderSupports();
      calculate();
      return;
    }

    const core = CORE_RULES[currentCore];
    currentPool = normalSupports
      .filter((support) => core.colors.includes(support.colour) && isCompatible(currentSkill, support))
      .sort((a, b) => getSupportName(a).localeCompare(getSupportName(b)));

    clearSelection();
    $("poolSummary").textContent =
      currentPool.length + " eligible normal supports for " + core.name +
      ". The 1/3 detrimental outcome is accounted for separately.";
    $("skillDetails").textContent =
      skillLabel(currentSkill) + " · " + (currentSkill.active_skill.types || []).join(", ");
    renderSupports();
    calculate();
  }

  function renderSupports() {
    const container = $("supportList");
    const query = $("supportSearch").value.trim().toLowerCase();
    const visible = currentPool.filter((support) => getSupportName(support).toLowerCase().includes(query));
    container.replaceChildren();

    if (!currentSkill) {
      const message = document.createElement("p");
      message.className = "empty";
      message.textContent = "Choose a skill first.";
      container.append(message);
    } else if (!visible.length) {
      const message = document.createElement("p");
      message.className = "empty";
      message.textContent = currentPool.length ? "No supports match your search." : "No eligible supports found for this selection.";
      container.append(message);
    } else {
      for (const support of visible) {
        const label = document.createElement("label");
        label.className = "support-row";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = selectedIds.has(support.id);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) selectedIds.add(support.id);
          else selectedIds.delete(support.id);
          updateSelectionText();
          calculate();
        });

        const name = document.createElement("span");
        name.className = "support-name";
        name.textContent = getSupportName(support);

        const attribute = document.createElement("span");
        attribute.className = "attribute " + support.colour;
        attribute.textContent = COLOR_NAMES[support.colour];

        label.append(checkbox, name, attribute);
        container.append(label);
      }
    }

    updateSelectionText();
  }

  function updateSelectionText() {
    $("selectedCount").textContent = selectedIds.size + " of " + currentPool.length + " supports selected as acceptable.";
  }

  function attemptsFor(target, probability) {
    if (probability <= 0) return "—";
    if (probability >= 1) return "1";
    return String(Math.ceil(Math.log(1 - target) / Math.log(1 - probability)));
  }

  function calculate() {
    const total = currentPool.length;
    const wanted = selectedIds.size;
    const probability = total > 0 ? (2 / 3) * (wanted / total) : 0;
    const attempts = Math.max(1, Math.min(100000, Number($("attempts").value) || 1));
    const cumulative = probability > 0 ? 1 - Math.pow(1 - probability, attempts) : 0;

    $("chance").textContent = (probability * 100).toFixed(2) + "%";
    $("fraction").textContent = total
      ? wanted + " / " + total + " acceptable normal supports × 2/3 normal-outcome chance"
      : "Choose a skill and Soul Core";
    $("average").textContent = probability > 0 ? (1 / probability).toFixed(2) : "—";
    $("median").textContent = attemptsFor(0.5, probability);
    $("ninety").textContent = attemptsFor(0.9, probability);
    $("ninetyfive").textContent = attemptsFor(0.95, probability);
    $("cumulative").textContent = (cumulative * 100).toFixed(2) + "%";
    $("attemptLabel").textContent = "After " + attempts + " attempts";
    $("selectedCount").textContent = wanted + " of " + total + " supports selected as acceptable.";
  }

  function selectVisible() {
    const query = $("supportSearch").value.trim().toLowerCase();
    for (const support of currentPool) {
      if (getSupportName(support).toLowerCase().includes(query)) selectedIds.add(support.id);
    }
    renderSupports();
    calculate();
  }

  function clearAll() {
    clearSelection();
    renderSupports();
    calculate();
  }

  async function loadData() {
    try {
      $("dataStatus").textContent = "Loading Path of Exile 1 gem data…";
      const paths = [
        "./data/skill-gems.json",
        "./data/support-gems.json",
        "./data/level-requirements.json",
        "./data/import-metadata.json"
      ];
      const responses = await Promise.all(paths.map((path) => fetch(path)));
      for (const response of responses) {
        if (!response.ok) throw new Error("Could not load " + response.url + " (" + response.status + ").");
      }
      const [skillData, supportData, levelData, importData] = await Promise.all(responses.map((response) => response.json()));

      skills = skillData.filter(isEligibleSkill).sort((a, b) => skillLabel(a).localeCompare(skillLabel(b)));
      const uniqueSupports = new Map();
      for (const support of supportData.filter(isEligibleNormalSupport)) {
        const key = support.colour + "|" + getSupportName(support);
        if (!uniqueSupports.has(key)) uniqueSupports.set(key, support);
      }
      normalSupports = Array.from(uniqueSupports.values());
      levelRules = levelData || {};

      $("gameVersion").textContent = "PoE 1 · Game data " + (importData.game_version || levelData.game_version || "current");
      $("dataStatus").textContent =
        "Loaded " + skills.length + " skills and " + normalSupports.length + " normal supports. Bad modifiers are excluded from the list.";
      $("skillSelect").disabled = false;
      renderSkillOptions();
      renderSupports();
      calculate();
    } catch (error) {
      $("dataStatus").textContent = "Game data could not be loaded: " + error.message;
      $("dataStatus").classList.add("error");
      $("skillSelect").disabled = true;
    }
  }

  $("skillSearch").addEventListener("input", renderSkillOptions);
  $("skillSelect").addEventListener("change", chooseSkill);
  $("supportSearch").addEventListener("input", renderSupports);
  $("attempts").addEventListener("input", calculate);
  $("selectVisible").addEventListener("click", selectVisible);
  $("clearSelection").addEventListener("click", clearAll);

  document.querySelectorAll("[data-core]").forEach((button) => {
    button.addEventListener("click", () => {
      currentCore = button.dataset.core;
      document.querySelectorAll("[data-core]").forEach((item) => item.classList.toggle("active", item === button));
      clearSelection();
      buildPool();
    });
  });

  loadData();
})();
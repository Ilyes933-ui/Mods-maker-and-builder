(() => {
  const $ = (id) => document.getElementById(id);
  const urlInput = $("aiBackendUrl");
  const status = $("aiConnectionStatus");
  const modelSelect = $("aiModel");
  const connectButton = $("connectAiBackend");
  const sendButton = $("sendAiRequest");
  if (!urlInput || !status || !modelSelect || !connectButton || !sendButton) return;

  const DEFAULT_BACKEND_URL = "https://mods-maker-backend.onrender.com";
  const savedUrl = localStorage.getItem("mmb-ai-backend-url") || DEFAULT_BACKEND_URL;
  urlInput.value = savedUrl;
  let connected = false;
  setStatus("رابط الخادم جاهز. اضغط اختبار الاتصال لتحميل النماذج المهيأة.");

  function baseUrl() {
    return urlInput.value.trim().replace(/\/$/, "");
  }
  function setStatus(message) {
    status.textContent = message;
  }
  function setBusy(busy) {
    connectButton.disabled = busy;
    sendButton.disabled = busy;
  }

  connectButton.addEventListener("click", async () => {
    const base = baseUrl();
    if (!/^https?:\/\//i.test(base)) {
      setStatus("أدخل رابط خادم صحيحاً يبدأ بـ https://");
      return;
    }
    setBusy(true);
    connected = false;
    setStatus("جارٍ اختبار الاتصال...");
    try {
      const health = await fetch(base + "/health");
      if (!health.ok) throw new Error("تعذر الوصول إلى مسار health.");
      const data = await fetch(base + "/api/ai/models");
      const payload = await data.json().catch(() => ({}));
      if (!data.ok) {
        const detail = payload.details || payload.error || "تعذر تحميل قائمة النماذج.";
        throw new Error(detail);
      }
      const models = Array.isArray(payload.models) ? payload.models : [];
      modelSelect.innerHTML = "";
      if (!models.length) {
        modelSelect.add(new Option("قائمة النماذج غير متاحة حالياً", ""));
        connected = false;
        localStorage.setItem("mmb-ai-backend-url", base);
        setStatus("الخادم متصل، لكن لم يتم تحميل أي نموذج. راجع سجل الخادم وإعدادات مزود النماذج.");
        return;
      }
      models.forEach((m) => { const option = new Option(m.name + (m.provider ? " · " + m.provider : ""), m.id); option.disabled = m.configured === false; modelSelect.add(option); });
      connected = Boolean(payload.configured);
      localStorage.setItem("mmb-ai-backend-url", base);
      setStatus(payload.configured
        ? "تم الاتصال وتحميل " + models.length + " نموذجاً من إعدادات الخادم."
        : "الخادم متصل، لكن مفتاح مزود الذكاء الاصطناعي غير مضبوط على الخادم.");
    } catch (error) {
      setStatus("فشل الاتصال: " + error.message + " تحقق من رابط الخادم وإعداد CORS.");
    } finally {
      setBusy(false);
    }
  });


  const compareButton = $("comparePrompts");
  if (compareButton) compareButton.onclick = async () => {
    const base = baseUrl();
    const idea = $("aiPrompt").value.trim();
    const task = $("aiTask").selectedOptions[0]?.textContent || "Minecraft development";
    const chosenModels = Array.from(modelSelect.options).filter((option) => option.value && !option.disabled).map((option) => option.value);
    if (!connected || !chosenModels.length) { setStatus("اتصل بالخادم وحمّل النماذج أولاً."); return; }
    if (!idea) { setStatus("اكتب تفاصيل المهمة أولاً."); return; }
    setBusy(true);
    $("aiOutput").textContent = "جارٍ إرسال الطلب إلى النماذج المحددة...";
    try {
      const response = await fetch(base + "/api/ai/compare", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          models: chosenModels.slice(0, 10),
          system: "You are a careful Minecraft modding assistant. State assumptions and compatibility limits.",
          message: "Task: " + task + "\n\nUser request:\n" + idea
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.details || payload.error || "HTTP " + response.status);
      $("aiOutput").textContent = (payload.results || []).map((item) =>
        "=== " + item.model + " ===\n" + (item.answer || ("Error: " + item.error))
      ).join("\n\n");
      setStatus("اكتملت المقارنة: " + (payload.count || 0) + " نماذج.");
    } catch (error) {
      $("aiOutput").textContent = "تعذرت المقارنة: " + error.message;
      setStatus("تحقق من اتصال الخادم وإعداد مزود النماذج.");
    } finally { setBusy(false); }
  };

  sendButton.addEventListener("click", async () => {
    const base = baseUrl();
    const model = modelSelect.value;
    const idea = $("aiPrompt").value.trim();
    const task = $("aiTask").selectedOptions[0]?.textContent || "مساعدة في Minecraft";
    if (!connected || !model || modelSelect.selectedOptions[0]?.disabled) {
      setStatus("اتصل بالخادم أولاً واختر نموذجاً مضبوطاً.");
      return;
    }
    if (!idea) {
      setStatus("اكتب تفاصيل المهمة أولاً.");
      return;
    }
    setBusy(true);
    $("aiOutput").textContent = "جارٍ إرسال الطلب...";
    setStatus("يتم الاتصال بمزود الذكاء الاصطناعي...");
    try {
      const response = await fetch(base + "/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          system: "You are a careful Minecraft modding assistant. Ask for missing edition, version, loader, and platform details. Never claim compatibility without evidence.",
          message: "Task: " + task + "\n\nUser request:\n" + idea
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.details || payload.error || "HTTP " + response.status);
      $("aiOutput").textContent = payload.answer || "لم يرجع النموذج إجابة نصية.";
      setStatus("وصل الرد من النموذج: " + (payload.model || model));
    } catch (error) {
      $("aiOutput").textContent = "تعذر تنفيذ الطلب. " + error.message;
      setStatus("فشل الطلب؛ تحقق من إعدادات الخادم ومزود النموذج.");
    } finally {
      setBusy(false);
    }
  });
})();
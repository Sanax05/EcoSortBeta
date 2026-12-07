// ==========================================
// 1. CONFIGURACIÓN DEL MODELO
// ==========================================

const URL_MODELO = "https://teachablemachine.withgoogle.com/models/5-Sl_JNtr/";

let model;
let webcam;

// ==========================================
// 2. MENÚ DE SECCIONES
// ==========================================

function showSection(id) {
    document.querySelectorAll(".section").forEach(function (section) {
        section.classList.toggle("active", section.id === id);
    });

    document.querySelectorAll(".tab").forEach(function (tab) {
        tab.classList.toggle("active", tab.dataset.section === id);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
        showSection(tab.dataset.section);
    });
});

// ==========================================
// 3. INICIAR EL SISTEMA
// ==========================================

async function init() {
    const button = document.getElementById("startButton");

    button.disabled = true;
    button.innerText = "Cargando modelo...";

    try {
        model = await tmImage.load(
            URL_MODELO + "model.json",
            URL_MODELO + "metadata.json"
        );

        webcam = new tmImage.Webcam(300, 300, true);
        await webcam.setup();
        await webcam.play();

        document.getElementById("webcam-container").appendChild(webcam.canvas);
        button.innerText = "Cámara activa";

        window.requestAnimationFrame(loop);

    } catch (error) {
        console.error("Error al iniciar:", error);

        button.disabled = false;
        button.innerText = "Reintentar";

        document.getElementById("result").innerText =
            "No se pudo iniciar el sistema. Verifica la URL y los permisos de cámara.";
    }
}

// ==========================================
// 4. BUCLE DE CLASIFICACIÓN
// ==========================================

async function loop() {
    webcam.update();
    await predict();
    window.requestAnimationFrame(loop);
}

// ==========================================
// 5. IDENTIFICACIÓN DE RESIDUOS
// ==========================================

async function predict() {
    const predictions = await model.predict(webcam.canvas);
    const labelContainer = document.getElementById("label-container");

    labelContainer.innerHTML = "";
    let best = predictions[0];

    predictions.forEach(function (prediction) {
        const percent = (prediction.probability * 100).toFixed(1);

        const row = document.createElement("div");
        row.className = "row";

        const text = document.createElement("span");
        text.innerText = prediction.className + ": " + percent + "%";

        const bar = document.createElement("div");
        bar.className = "bar";

        const fill = document.createElement("div");
        fill.style.width = percent + "%";

        bar.appendChild(fill);
        row.append(text, bar);
        labelContainer.appendChild(row);

        if (prediction.probability > best.probability) {
            best = prediction;
        }
    });

    const result = document.getElementById("result");
    const recommendation = document.getElementById("recommendation");

    // Si la confianza es baja, no se afirma una categoría
    if (best.probability < 0.7) {
        result.innerText = "No estoy seguro, acerca más el objeto";
        recommendation.innerText = "";
        return;
    }

    result.innerText = best.className + " - " +
        (best.probability * 100).toFixed(1) + "% de confianza";

    showRecommendation(best.className);
}

// ==========================================
// 6. RECOMENDACIONES DE RECICLAJE
// ==========================================

// Quita mayúsculas y tildes para comparar los nombres sin errores
function normalize(text) {
    return text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function showRecommendation(category) {
    const recommendations = {
        "residuos organicos":
            "🟤 Tacho marrón. Separa los restos de alimentos y otros materiales biodegradables.",
        "residuos inorganicos":
            "Revisa si puede reciclarse (tacho verde). Si no se puede aprovechar, va al tacho negro.",
        "residuos compostables":
            "🟤 Tacho marrón. Puedes usarlo para hacer compost y producir abono natural.",
        "reciclaje":
            "🟢 Tacho verde. Entrégalo limpio y seco para que pueda reciclarse."
    };

    document.getElementById("recommendation").innerText =
        recommendations[normalize(category)] ||
        "No se encontró una recomendación para esta categoría.";
}
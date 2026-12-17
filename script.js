
const FIREBASE_URL = "https://firestore.googleapis.com/v1/projects/mari-168/databases/(default)/documents/dadosEstudantes";

const form = document.getElementById("studentForm");
const saveButton = document.getElementById("saveButton");
const resetButton = document.getElementById("resetButton");
const messageArea = document.getElementById("messageArea");
const totalHoursElement = document.getElementById("totalHours");
const hoursStatus = document.getElementById("hoursStatus");
const progressBar = document.getElementById("progressBar");

const cursos = [
    "Administração", "Arquitetura e Urbanismo", "Artes Visuais (Bacharelado)",
    "Artes Visuais (Licenciatura)", "Ciência da Computação", "Ciência da Religião",
    "Ciências Biológicas", "Ciências Contábeis", "Ciências Econômicas",
    "Ciências Exatas", "Ciências Humanas", "Ciências Sociais", "Cinema e Audiovisual",
    "Design", "Direito", "Educação Física", "Enfermagem",
    "Engenharia Ambiental e Sanitária", "Engenharia Civil", "Engenharia Computacional",
    "Engenharia de Produção", "Engenharia Elétrica – Energia",
    "Engenharia Elétrica – Robótica e Automação Industrial",
    "Engenharia Elétrica – Sistemas de Potência",
    "Engenharia Elétrica – Sistemas Eletrônicos",
    "Engenharia Elétrica – Telecomunicações", "Engenharia Mecânica", "Estatística",
    "Farmácia", "Filosofia", "Física", "Fisioterapia", "Geografia", "História",
    "Jornalismo", "Letras – Bacharelado em Tradução", "Letras – Libras",
    "Letras – Licenciaturas", "Matemática", "Medicina", "Medicina Veterinária",
    "Moda", "Música – Canto | Flauta Transversal | Piano | Violão | Violino | Violoncelo | Composição | Licenciatura",
    "Nutrição", "Odontologia", "Pedagogia", "Psicologia", "Química",
    "Rádio, TV e Internet", "Serviço Social", "Sistemas de Informação", "Turismo"
];

const activities = ["sono", "estudo", "trabalho", "lazer", "deslocamento", "outros"];

function renderCurso() {
    const options = cursos.map(curso =>
        `<option value="${escapeHtml(curso)}">${escapeHtml(curso)}</option>`
    ).join("");

    return `
        <div class="field">
            <label for="curso">Curso <span>*</span></label>
            <select id="curso" name="curso" required>
                <option value="">Selecione</option>
                ${options}
            </select>
        </div>`;
}

function showMessage(message, type = "success") {
    messageArea.innerHTML = `<div class="message ${type}">${escapeHtml(message)}</div>`;

    if (type !== "loading") {
        setTimeout(() => {
            messageArea.innerHTML = "";
        }, 3500);
    }
}

function setButtonLoading(loading) {
    saveButton.disabled = loading;
    saveButton.textContent = loading ? "Salvando..." : "Salvar pesquisa";
}

function getActivityData(activity) {
    const days = [
        ...form.querySelectorAll(`input[name="${activity}Dias"]:checked`)
    ].map(input => input.value);

    const hoursPerDay = Number(
        document.getElementById(`${activity}HorasDia`).value || 0
    );

    return {
        dias: days,
        horasPorDia: hoursPerDay,
        horasSemanais: days.length * hoursPerDay
    };
}

function getRoutineData() {
    return Object.fromEntries(
        activities.map(activity => [
            activity,
            getActivityData(activity)
        ])
    );
}

function getTotalHours() {
    return Object.values(getRoutineData()).reduce(
        (sum, activity) => sum + activity.horasSemanais,
        0
    );
}

function updateActivityTotal(activity) {
    const data = getActivityData(activity);

    document.getElementById(`${activity}Value`).textContent =
        `${formatNumber(data.horasSemanais)} h/sem`;

    updateHoursSummary();
}

function updateHoursSummary() {
    const total = getTotalHours();
    const percentage = Math.min((total / 168) * 100, 100);

    totalHoursElement.textContent = formatNumber(total);
    hoursStatus.textContent = `${formatNumber(total)} / 168 h`;
    progressBar.style.width = `${percentage}%`;

    hoursStatus.classList.remove("complete", "invalid");
    progressBar.classList.remove("complete", "over");

    if (Math.abs(total - 168) < 0.001) {
        hoursStatus.classList.add("complete");
        progressBar.classList.add("complete");
    } else if (total > 168) {
        hoursStatus.classList.add("invalid");
        progressBar.classList.add("over");
    }
}

function getFormData() {
    const routine = getRoutineData();
    const fields = {};

    for (const [activity, data] of Object.entries(routine)) {
        fields[activity] = {
            mapValue: {
                fields: {
                    dias: {
                        arrayValue: {
                            values: data.dias.map(day => ({
                                stringValue: day
                            }))
                        }
                    },
                    horasPorDia: {
                        doubleValue: data.horasPorDia
                    },
                    horasSemanais: {
                        doubleValue: data.horasSemanais
                    }
                }
            }
        };
    }

    fields.totalHorasSemanais = {
        doubleValue: getTotalHours()
    };

    fields.curso = {
        stringValue: document.getElementById("curso").value.trim()
    };

    fields.instUFJF = {
        stringValue: document.getElementById("instUFJF").value
    };

    fields.notaMedia = {
        doubleValue: Number(document.getElementById("notaMedia").value)
    };

    fields.versaoFormulario = {
        integerValue: "2"
    };

    return { fields };
}

function validateForm(data) {
    const course = data.fields.curso.stringValue;
    const grade = data.fields.notaMedia.doubleValue;

    if (!course) {
        return "Informe o curso.";
    }

    if (!Number.isFinite(grade) || grade < 0 || grade > 100) {
        return "Informe uma nota média entre 0 e 100.";
    }

    for (const activity of activities) {
        const item = getActivityData(activity);

        if (
            item.hoursPerDay < 0 ||
            item.hoursPerDay > 24 ||
            !Number.isFinite(item.hoursPerDay)
        ) {
            return `Informe um número válido de horas para ${activity}.`;
        }

        if (item.hoursPerDay > 0 && item.dias.length === 0) {
            return `Selecione ao menos um dia para ${activity}.`;
        }

        if (item.dias.length > 0 && item.hoursPerDay === 0) {
            return `Informe as horas por dia para ${activity}.`;
        }
    }

    if (Math.abs(getTotalHours() - 168) > 0.001) {
        return "A distribuição da rotina precisa totalizar exatamente 168 horas.";
    }

    return "";
}

async function saveData(data) {
    const response = await fetch(FIREBASE_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const detail = await response.text();

        throw new Error(
            `Não foi possível salvar no Firestore. ${detail}`
        );
    }

    return response.json();
}

function formatNumber(value) {
    return Number(value).toLocaleString("pt-BR", {
        maximumFractionDigits: 1
    });
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function resetForm() {
    form.reset();

    activities.forEach(activity => {
        updateActivityTotal(activity);
    });

    updateHoursSummary();
}

async function handleSubmit(event) {
    event.preventDefault();

    const data = getFormData();
    const error = validateForm(data);

    if (error) {
        showMessage(error, "error");
        return;
    }

    setButtonLoading(true);

    try {
        await saveData(data);

        showMessage("Pesquisa salva com sucesso.", "success");

        resetForm();

    } catch (error) {
        showMessage(error.message, "error");

    } finally {
        setButtonLoading(false);
    }
}

document.querySelector(".field-grid").insertAdjacentHTML(
    "afterbegin",
    renderCurso()
);

for (const activity of activities) {
    form.querySelectorAll(`input[name="${activity}Dias"]`).forEach(input => {
        input.addEventListener("change", () => {
            updateActivityTotal(activity);
        });
    });

    document
        .getElementById(`${activity}HorasDia`)
        .addEventListener("input", () => {
            updateActivityTotal(activity);
        });

    updateActivityTotal(activity);
}

form.addEventListener("submit", handleSubmit);
resetButton.addEventListener("click", resetForm);

updateHoursSummary();


const FIREBASE_URL = "https://firestore.googleapis.com/v1/projects/mari-168/databases/(default)/documents/dadosEstudantes";
// ======================================================
// MARI - MODELO DE ALOCAÇÃO DA ROTINA E IMPACTO ACADÊMICO
// ======================================================

// // FIREBASE
// const FIREBASE_URL =
//     "https://firestore.googleapis.com/v1/projects/mari-168/databases/(default)/documents/dadosEstudantes";

// ELEMENTOS
const form = document.getElementById("studentForm");
const saveButton = document.getElementById("saveButton");
const resetButton = document.getElementById("resetButton");
const messageArea = document.getElementById("messageArea");

const totalHoursElement = document.getElementById("totalHours");
const hoursStatus = document.getElementById("hoursStatus");
const progressBar = document.getElementById("progressBar");

const TOTAL_HORAS_SEMANA = 168;
const TOLERANCIA = 0.001;

let saving = false;
let messageTimeout = null;


// ======================================================
// CURSOS
// ======================================================

const cursos = [
    "Administração",
    "Arquitetura e Urbanismo",
    "Artes Visuais (Bacharelado)",
    "Artes Visuais (Licenciatura)",
    "Ciência da Computação",
    "Ciência da Religião",
    "Ciências Biológicas",
    "Ciências Contábeis",
    "Ciências Econômicas",
    "Ciências Exatas",
    "Ciências Humanas",
    "Ciências Sociais",
    "Cinema e Audiovisual",
    "Design",
    "Direito",
    "Educação Física",
    "Enfermagem",
    "Engenharia Ambiental e Sanitária",
    "Engenharia Civil",
    "Engenharia Computacional",
    "Engenharia de Produção",
    "Engenharia Elétrica – Energia",
    "Engenharia Elétrica – Robótica e Automação Industrial",
    "Engenharia Elétrica – Sistemas de Potência",
    "Engenharia Elétrica – Sistemas Eletrônicos",
    "Engenharia Elétrica – Telecomunicações",
    "Engenharia Mecânica",
    "Estatística",
    "Farmácia",
    "Filosofia",
    "Física",
    "Fisioterapia",
    "Geografia",
    "História",
    "Jornalismo",
    "Letras – Bacharelado em Tradução",
    "Letras – Libras",
    "Letras – Licenciaturas",
    "Matemática",
    "Medicina",
    "Medicina Veterinária",
    "Moda",
    "Música – Canto | Flauta Transversal | Piano | Violão | Violino | Violoncelo | Composição | Licenciatura",
    "Nutrição",
    "Odontologia",
    "Pedagogia",
    "Psicologia",
    "Química",
    "Rádio, TV e Internet",
    "Serviço Social",
    "Sistemas de Informação",
    "Turismo"
];


// ======================================================
// ATIVIDADES
// ======================================================

const activities = [
    "sono",
    "estudo",
    "trabalho",
    "lazer",
    "deslocamento",
    "outros"
];


// ======================================================
// FUNÇÕES AUXILIARES
// ======================================================

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


function formatNumber(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "0";
    }

    return number.toLocaleString("pt-BR", {
        maximumFractionDigits: 2
    });
}


function getElement(id) {
    return document.getElementById(id);
}


function parseHours(value) {
    const text = String(value ?? "").trim();

    if (text === "") {
        return 0;
    }

    // Aceita decimal com vírgula ou ponto.
    const normalized = text.replace(",", ".");

    if (!/^\d+(\.\d+)?$/.test(normalized)) {
        return NaN;
    }

    return Number(normalized);
}


// ======================================================
// CURSO
// ======================================================

function renderCurso() {
    const options = cursos.map(curso => {
        const safeCurso = escapeHtml(curso);

        return `
            <option value="${safeCurso}">
                ${safeCurso}
            </option>
        `;
    }).join("");

    return `
        <div class="field">
            <label for="curso">
                Curso <span>*</span>
            </label>

            <select id="curso" name="curso" required>
                <option value="">Selecione</option>
                ${options}
            </select>
        </div>
    `;
}


// ======================================================
// MENSAGENS
// ======================================================

function showMessage(message, type = "success") {
    if (!messageArea) {
        console.log(message);
        return;
    }

    if (messageTimeout) {
        clearTimeout(messageTimeout);
        messageTimeout = null;
    }

    messageArea.innerHTML = `
        <div class="message ${type}">
            ${escapeHtml(message)}
        </div>
    `;

    if (type !== "loading") {
        messageTimeout = setTimeout(() => {
            messageArea.innerHTML = "";
            messageTimeout = null;
        }, 6000);
    }
}


// ======================================================
// BOTÃO DE SALVAMENTO
// ======================================================

function setButtonLoading(loading) {
    saving = loading;

    if (!saveButton) {
        return;
    }

    saveButton.disabled = loading;

    saveButton.textContent = loading
        ? "Salvando..."
        : "Salvar pesquisa";
}


// ======================================================
// DADOS DAS ATIVIDADES
// ======================================================

function getActivityData(activity) {
    const checkedInputs = form.querySelectorAll(
        `input[name="${activity}Dias"]:checked`
    );

    const days = Array.from(checkedInputs).map(
        input => input.value
    );

    const hoursInput = getElement(`${activity}HorasDia`);

    const hoursPerDay = hoursInput
        ? parseHours(hoursInput.value)
        : NaN;

    const weeklyHours = Number.isFinite(hoursPerDay)
        ? days.length * hoursPerDay
        : NaN;

    return {
        dias: days,
        horasPorDia: hoursPerDay,
        horasSemanais: weeklyHours
    };
}


// ======================================================
// ROTINA COMPLETA
// ======================================================

function getRoutineData() {
    const routine = {};

    for (const activity of activities) {
        routine[activity] = getActivityData(activity);
    }

    return routine;
}


// ======================================================
// TOTAL DE HORAS
// ======================================================

function getTotalHours() {
    const routine = getRoutineData();

    let total = 0;

    for (const activity of activities) {
        const hours = routine[activity].horasSemanais;

        if (!Number.isFinite(hours)) {
            return NaN;
        }

        total += hours;
    }

    return total;
}


// ======================================================
// ATUALIZAÇÃO DE CADA ATIVIDADE
// ======================================================

function updateActivityTotal(activity) {
    const data = getActivityData(activity);

    const valueElement = getElement(`${activity}Value`);

    if (valueElement) {
        valueElement.textContent =
            Number.isFinite(data.horasSemanais)
                ? `${formatNumber(data.horasSemanais)} h/sem`
                : "Horas inválidas";
    }

    updateHoursSummary();
}


// ======================================================
// RESUMO DAS 168 HORAS
// ======================================================

function updateHoursSummary() {
    const total = getTotalHours();

    const validTotal = Number.isFinite(total);

    const percentage = validTotal
        ? Math.max(
            0,
            Math.min((total / TOTAL_HORAS_SEMANA) * 100, 100)
        )
        : 0;

    if (totalHoursElement) {
        totalHoursElement.textContent = validTotal
            ? formatNumber(total)
            : "Inválido";
    }

    if (hoursStatus) {
        hoursStatus.textContent = validTotal
            ? `${formatNumber(total)} / 168 h`
            : "Verifique as horas informadas";

        hoursStatus.classList.remove(
            "complete",
            "invalid"
        );
    }

    if (progressBar) {
        progressBar.style.width = `${percentage}%`;

        progressBar.classList.remove(
            "complete",
            "over"
        );
    }

    if (!validTotal || total > TOTAL_HORAS_SEMANA + TOLERANCIA) {
        hoursStatus?.classList.add("invalid");
        progressBar?.classList.add("over");

        return;
    }

    if (Math.abs(total - TOTAL_HORAS_SEMANA) <= TOLERANCIA) {
        hoursStatus?.classList.add("complete");
        progressBar?.classList.add("complete");
    }
}


// ======================================================
// VALIDAÇÃO DO FORMULÁRIO
// ======================================================

function validateForm() {
    const cursoInput = getElement("curso");
    const notaInput = getElement("notaMedia");
    const instInput = getElement("instUFJF");

    const course = cursoInput?.value.trim() || "";
    const gradeText = notaInput?.value.trim() || "";
    const institution = instInput?.value || "";

    if (!course) {
        return "Informe o curso.";
    }

    if (!institution) {
        return "Informe a instituição de ensino.";
    }

    if (gradeText === "") {
        return "Informe a nota média.";
    }

    const grade = parseHours(gradeText);

    if (
        !Number.isFinite(grade) ||
        grade < 0 ||
        grade > 100
    ) {
        return "Informe uma nota média entre 0 e 100.";
    }

    for (const activity of activities) {
        const item = getActivityData(activity);

        // Validação numérica
        if (
            !Number.isFinite(item.horasPorDia) ||
            item.horasPorDia < 0 ||
            item.horasPorDia > 24
        ) {
            return `Informe um número válido de horas para ${activity}.`;
        }

        // Horas informadas sem selecionar dias
        if (
            item.horasPorDia > 0 &&
            item.dias.length === 0
        ) {
            return `Selecione ao menos um dia para ${activity}.`;
        }

        // Dias selecionados sem informar horas
        if (
            item.dias.length > 0 &&
            item.horasPorDia === 0
        ) {
            return `Informe as horas por dia para ${activity}.`;
        }

        // Total individual da atividade
        if (
            !Number.isFinite(item.horasSemanais) ||
            item.horasSemanais < 0 ||
            item.horasSemanais > TOTAL_HORAS_SEMANA
        ) {
            return `O total semanal de ${activity} é inválido.`;
        }
    }

    const total = getTotalHours();

    if (!Number.isFinite(total)) {
        return "Existem valores inválidos na distribuição das horas.";
    }

    if (Math.abs(total - TOTAL_HORAS_SEMANA) > TOLERANCIA) {
        return (
            `A distribuição precisa totalizar exatamente 168 horas. ` +
            `Total atual: ${formatNumber(total)} horas.`
        );
    }

    return "";
}


// ======================================================
// CONVERSÃO DOS DADOS PARA O FIRESTORE
// ======================================================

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
                                stringValue: String(day)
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
        stringValue: getElement("curso").value.trim()
    };

    fields.instUFJF = {
        stringValue: getElement("instUFJF").value
    };

    fields.notaMedia = {
        doubleValue: parseHours(
            getElement("notaMedia").value
        )
    };

    fields.versaoFormulario = {
        integerValue: "2"
    };

    return { fields };
}


// ======================================================
// SALVAMENTO NO FIRESTORE
// ======================================================

async function saveData(data) {
    let response;

    try {
        response = await fetch(FIREBASE_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)
        });

    } catch (error) {
        console.error("Erro de conexão:", error);

        throw new Error(
            "Não foi possível conectar ao Firebase. Verifique a conexão com a internet."
        );
    }

    let result;

    try {
        result = await response.json();

    } catch (error) {
        throw new Error(
            `O Firebase retornou uma resposta inválida. HTTP ${response.status}.`
        );
    }

    if (!response.ok) {
        console.error("Erro do Firestore:", result);

        const firebaseMessage =
            result?.error?.message ||
            "Erro desconhecido.";

        if (response.status === 400) {
            throw new Error(
                `Erro 400: dados inválidos. ${firebaseMessage}`
            );
        }

        if (response.status === 401) {
            throw new Error(
                `Erro 401: autenticação necessária. ${firebaseMessage}`
            );
        }

        if (response.status === 403) {
            throw new Error(
                `Erro 403: acesso negado pelas permissões do Firebase. ${firebaseMessage}`
            );
        }

        if (response.status === 404) {
            throw new Error(
                `Erro 404: projeto, banco de dados ou coleção não encontrado. ${firebaseMessage}`
            );
        }

        throw new Error(
            `Erro ${response.status}: ${firebaseMessage}`
        );
    }

    if (!result.name) {
        throw new Error(
            "O Firebase não confirmou a criação do documento."
        );
    }

    console.log("Pesquisa salva:", result.name);

    return result;
}


// ======================================================
// LIMPAR FORMULÁRIO
// ======================================================

function resetForm() {
    if (!form) {
        return;
    }

    form.reset();

    for (const activity of activities) {
        updateActivityTotal(activity);
    }

    updateHoursSummary();
}


// ======================================================
// ENVIO DO FORMULÁRIO
// ======================================================

async function handleSubmit(event) {
    event.preventDefault();

    // Impede múltiplos envios simultâneos
    if (saving) {
        return;
    }

    // Valida antes de gerar o JSON
    const validationError = validateForm();

    if (validationError) {
        showMessage(validationError, "error");
        return;
    }

    const data = getFormData();

    setButtonLoading(true);

    showMessage(
        "Salvando pesquisa...",
        "loading"
    );

    try {
        const result = await saveData(data);

        console.log(
            "Documento criado com sucesso:",
            result.name
        );

        resetForm();

        showMessage(
            "Pesquisa salva com sucesso.",
            "success"
        );

    } catch (error) {
        console.error(
            "Erro ao salvar pesquisa:",
            error
        );

        showMessage(
            error.message ||
            "Não foi possível salvar a pesquisa.",
            "error"
        );

    } finally {
        setButtonLoading(false);
    }
}


// ======================================================
// INICIALIZAÇÃO
// ======================================================

function initializeForm() {
    if (!form) {
        console.error(
            "Formulário studentForm não encontrado."
        );

        return;
    }

    // Insere o campo de curso apenas se ainda não existir
    const fieldGrid = document.querySelector(".field-grid");

    if (fieldGrid && !getElement("curso")) {
        fieldGrid.insertAdjacentHTML(
            "afterbegin",
            renderCurso()
        );
    }

    // Configura eventos das atividades
    for (const activity of activities) {
        const dayInputs = form.querySelectorAll(
            `input[name="${activity}Dias"]`
        );

        dayInputs.forEach(input => {
            input.addEventListener("change", () => {
                updateActivityTotal(activity);
            });
        });

        const hoursInput = getElement(
            `${activity}HorasDia`
        );

        if (hoursInput) {
            hoursInput.addEventListener("input", () => {
                updateActivityTotal(activity);
            });

            hoursInput.addEventListener("change", () => {
                updateActivityTotal(activity);
            });

        } else {
            console.warn(
                `Campo ${activity}HorasDia não encontrado.`
            );
        }

        updateActivityTotal(activity);
    }

    // Envio
    form.addEventListener(
        "submit",
        handleSubmit
    );

    // Reset
    if (resetButton) {
        resetButton.addEventListener("click", event => {
            event.preventDefault();
            resetForm();
        });
    }

    // Estado inicial
    updateHoursSummary();

    console.log(
        "MARI inicializado com sucesso."
    );
}


// ======================================================
// INICIAR APÓS CARREGAMENTO DO HTML
// ======================================================

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeForm
    );
} else {
    initializeForm();
}

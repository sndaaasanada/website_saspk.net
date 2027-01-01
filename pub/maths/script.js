const DATA_URL = "../content.json"
const FALLBACK_URL = "https://raw.githubusercontent.com/sndaaasanada/website_saspk.net/refs/heads/main/pub/content.json"

const indexElement = document.getElementById("math-index")
const listElement = document.getElementById("math-list")
const statusElement = document.getElementById("math-status")
const searchElement = document.getElementById("search")

const descriptionKeys = new Set(["説明", "setumei", "description", "summary"])

async function fetchData() {
    for (const url of [DATA_URL, FALLBACK_URL]) {
        try {
            const response = await fetch(url, { cache: "no-store" })
            if (response.ok) return response.json()
        } catch {
            // Try the next source.
        }
    }
    throw new Error("数学データを取得できませんでした")
}

function createElement(tag, className, text) {
    const element = document.createElement(tag)
    if (className) element.className = className
    if (text !== undefined) element.textContent = text
    return element
}

function createLink(url, description) {
    const normalizedUrl = /^https?:\/\//i.test(url)
        ? url
        : `https://${url}`
    const link = createElement("a", "math-link-card")
    link.href = normalizedUrl
    link.target = "_blank"
    link.rel = "noopener noreferrer"

    const text = createElement("span", "math-link-text")
    text.append(
        createElement("strong", "", url),
        createElement("span", "", description)
    )
    link.append(
        text,
        createElement("span", "math-link-icon", "↗")
    )
    link.querySelector(".math-link-icon").setAttribute("aria-hidden", "true")
    return link
}

function createLegacyEntry(key, values, index) {
    const [title, summary, description, tag, reference] = values
    const entry = createElement("article", "topic-entry math-field", undefined)
    entry.id = `math-field-${index + 1}`

    const heading = createElement("header", "topic-entry-heading")
    heading.append(
        createElement("span", "topic-entry-number", String(index + 1).padStart(2, "0")),
        createElement("h2", "", title)
    )
    entry.append(
        heading,
        createElement("p", "topic-entry-description", description || summary)
    )
    if (tag || reference) {
        entry.append(createElement(
            "p",
            "topic-entry-details",
            [tag, reference].filter(Boolean).join(" / ")
        ))
    }
    entry.dataset.search = [key, title, summary, description, tag, reference]
        .join(" ")
        .toLocaleLowerCase()
    return entry
}

function createObjectEntry(key, record, index) {
    const entryId = `math-field-${index + 1}`
    const entry = createElement("article", "topic-entry math-field")
    entry.id = entryId

    const heading = createElement("header", "topic-entry-heading")
    heading.append(
        createElement("span", "topic-entry-number", String(index + 1).padStart(2, "0")),
        createElement("h2", "", key.replaceAll("_", " "))
    )
    entry.append(heading)

    const descriptionKey = Object.keys(record).find(keyName => descriptionKeys.has(keyName))
    const description = descriptionKey ? record[descriptionKey] : ""
    if (description) entry.append(createElement("p", "topic-entry-description", description))

    const links = Object.entries(record).filter(([name, value]) =>
        !descriptionKeys.has(name) &&
        typeof value === "string" &&
        name !== "タグ"
    )
    const grid = createElement("div", "math-link-grid")
    links.forEach(([url, text]) => grid.append(createLink(url, text)))
    entry.append(grid)

    entry.dataset.search = [
        key,
        description,
        ...links.flat()
    ].join(" ").toLocaleLowerCase()
    return entry
}

function filterEntries(query) {
    const searchText = query.trim().toLocaleLowerCase()
    let count = 0

    for (const entry of listElement.querySelectorAll(".topic-entry")) {
        const visible = !searchText || entry.dataset.search.includes(searchText)
        entry.hidden = !visible
        if (visible) count++
    }
    for (const link of indexElement.querySelectorAll("a")) {
        const entry = document.querySelector(link.hash)
        link.parentElement.hidden = !entry || entry.hidden
    }

    statusElement.hidden = !searchText
    statusElement.textContent = searchText
        ? count ? `${count}件の分野を表示中` : "一致する分野が見つかりませんでした。"
        : ""
    statusElement.classList.toggle("is-empty", searchText && count === 0)
}

async function loadMathFields() {
    try {
        const data = await fetchData()
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error("数学データの形式が正しくありません")
        }

        const entries = Object.entries(data)
        indexElement.replaceChildren(...entries.map(([key, value], index) => {
            const title = Array.isArray(value) ? value[0] : key.replaceAll("_", " ")
            const item = createElement("li")
            const link = createElement("a", "", title)
            link.href = `#math-field-${index + 1}`
            item.append(link)
            return item
        }))
        listElement.replaceChildren(...entries.map(([key, value], index) =>
            Array.isArray(value)
                ? createLegacyEntry(key, value, index)
                : createObjectEntry(key, value, index)
        ))

        statusElement.hidden = entries.length > 0
        if (!entries.length) {
            statusElement.textContent = "数学の分野はまだありません。"
            statusElement.classList.add("is-empty")
        }
    } catch (error) {
        statusElement.textContent = error.message
        statusElement.classList.add("is-error")
        statusElement.hidden = false
    }
}

searchElement.addEventListener("input", event => filterEntries(event.target.value))
loadMathFields()

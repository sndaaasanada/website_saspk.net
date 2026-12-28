const serviceList = document.getElementById("service-list")
const statusElement = document.getElementById("service-status")
const searchElement = document.getElementById("search")

function createElement(tag, className, text) {
    const element = document.createElement(tag)
    if (className) element.className = className
    if (text !== undefined) element.textContent = text
    return element
}

function readServiceData(item, index) {
    const name = item.dataset.name?.trim()
    const description = item.dataset.description?.trim() || ""
    const url = item.dataset.url?.trim()

    if (!name) {
        throw new Error(`${index + 1}件目のサービスに data-name がありません。`)
    }

    if (url) {
        let parsedUrl
        try {
            parsedUrl = new URL(url, document.baseURI)
        } catch {
            throw new Error(`${index + 1}件目のサービスの data-url が正しいURLではありません。`)
        }
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
            throw new Error(`${index + 1}件目のサービスURLには http または https を指定してください。`)
        }
    }

    return { name, description, url }
}

function createServiceEntry(service, index) {
    const item = createElement("li", "service-item")
    const article = createElement("article", "service-card")
    const heading = createElement("header", "service-card-heading")
    const number = createElement("span", "service-number", String(index + 1).padStart(2, "0"))
    const title = createElement("h2")
    if (service.url) {
        const link = createElement("a", "service-link", service.name)
        const arrow = createElement("span", "service-link-arrow", "↗")
        arrow.setAttribute("aria-hidden", "true")
        link.href = service.url
        link.target = "_blank"
        link.rel = "noopener noreferrer"
        link.append(arrow)
        title.append(link)
    } else {
        title.textContent = service.name
    }

    heading.append(number, title)
    article.append(heading)
    if (service.description) {
        article.append(createElement("p", "service-description", service.description))
    }
    item.append(article)
    item.dataset.search = `${service.name} ${service.description}`.toLocaleLowerCase()
    return item
}

function filterServices(query) {
    const searchText = query.trim().toLocaleLowerCase()
    let count = 0

    for (const item of serviceList.querySelectorAll(".service-item")) {
        const visible = !searchText || item.dataset.search.includes(searchText)
        item.hidden = !visible
        if (visible) count++
    }

    statusElement.classList.remove("is-error", "is-empty")
    if (!searchText && count === 0) {
        statusElement.textContent = "サービスはまだ登録されていません。"
        statusElement.classList.add("is-empty")
    } else if (count === 0) {
        statusElement.textContent = "一致するサービスが見つかりませんでした。"
        statusElement.classList.add("is-empty")
    } else {
        statusElement.textContent = searchText
            ? `${count}件のサービスを表示中`
            : `${count}件のサービス`
    }
}

function loadServices() {
    try {
        const data = Array.from(serviceList.children).map(readServiceData)
        serviceList.replaceChildren(...data.map(createServiceEntry))
        filterServices(searchElement.value)
    } catch (error) {
        console.error("サービス一覧の表示に失敗しました:", error)
        statusElement.textContent = error.message
        statusElement.classList.add("is-error")
    }
}

searchElement.addEventListener("input", event => filterServices(event.target.value))
loadServices()
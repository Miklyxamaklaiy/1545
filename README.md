# Плечо помощи — статическая версия (GitHub Pages)

Это **статический прототип** (HTML/CSS/JS), который можно сразу выложить на **GitHub Pages**.

## Как запустить локально
Открой `index.html` двойным кликом, или лучше через простой сервер:

### Вариант 1: VS Code
- Установи расширение **Live Server**
- Открой папку и нажми **Go Live**

### Вариант 2: Python (если установлен)
```bash
python -m http.server 8080
```
Открой: http://localhost:8080

## Как выложить на GitHub Pages
1. Создай репозиторий на GitHub (например `plecho-pomoshchi`)
2. Загрузи файлы из этого архива в корень репозитория
3. Открой: **Settings → Pages**
4. В разделе **Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `main` / Folder: **/(root)**
5. Сохрани — сайт будет доступен по адресу вида:
`https://<username>.github.io/<repo>/`

> Важно: это прототип без серверной части.
> Если хочешь, чтобы работал парсер/БД/админка на .NET — нужно хостить backend (Render/VPS/IIS и т.п.).

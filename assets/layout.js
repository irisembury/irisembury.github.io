"use strict"
let tocElement = null,canTocUpdate = true, tocLastHeading = 0,rowsInToc = [],pageHeadings = [],loadToc = false,pageLinks = [];
const HTML = document.documentElement, siteIcons = { 'youtube.com':'youtube-logo', 'youtu.be':'youtube-logo', 'twitch.tv':'twitch-logo', 'bsky.app':'bluesky-logo', 'x.com':'twitter-logo', 'twitter.com':'twitter-logo', 'facebook.com':'facebook-logo', 'substack.com':'substack-logo', 'instagram.com':'instagram-logo', 'reddit.com':'reddit-logo', 'medium.com':'medium-logo', 'wikipedia.org':'wikipedia-logo', 'patreon.com':'patreon-logo', 'tumblr.com':'tumblr-logo', 'discord.gg':'discord-logo', 'discord.com':'discord-logo' }, KEYWORDS = { cpp: "alignas alignof and and_eq asm auto bitand bitor bool break case catch char char16_t char32_t char8_t class co_await co_return co_yield compl concept const const_cast consteval constexpr constinit continue decltype default delete do double dynamic_cast else enum explicit export extern false final float for friend goto if inline int import long module mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while xor xor_eq", cs: "abstract add alias allows and args as ascending async await base bool break by byte case catch char checked class const continue decimal default delegate descending do double dynamic else enum equals event explicit extension extern false field file finally fixed float for foreach from get global goto group if implicit in init int interface internal into is join let lock long managed nameof namespace new nint not notnull nuint null object on operator or orderby out override params partial partial private protected public readonly record ref remove required return sbyte scoped sealed select set short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unmanaged unmanaged unsafe ushort using value var virtual void volatile when where where while with yield", java: "String abstract continue for new switch assert default goto package synchronized boolean do if private this break double implements protected throw byte else import public throws case enum instanceof return transient catch extends int short try char final interface static void class finally long strictfp volatile const float native super while", js: "await break case catch class const constructor continue debugger default delete do else enum export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof var void while with yield implements interface package private protected public static setInterval" }

function lineFormat(ele) {
    let fdata = (ele instanceof HTMLElement) ? ele.innerHTML : ele;
    fdata = fdata.split("\n").map(l => l.trim()).filter(l => l).map(
        line => {
            if (line.startsWith('<')) { return line; }
            if (line.startsWith(".") && !line.startsWith("..")) { return `<p class='fine'>${ autoFormat(line.substring(1).trimStart()) }</p>`; }
            if (line.startsWith('# ')) { return `<h3>${ autoFormat(line.substring(1).trimStart()) }</h3>`; }
            if (line.startsWith('- ') || line.startsWith('* ')) { return `<ul><li>${ autoFormat(line.substring(1).trimStart()) }</li></ul>`; }
            return `<p>${ autoFormat(line) }</p>`
        }
    ).join('').replaceAll('</ul><ul>','');
    
    if (ele instanceof HTMLElement) {
        ele.classList.remove('auto-format');
        ele.innerHTML = fdata;
        if (ele.classList.length == 0) { ele.removeAttribute("class"); }
    }
    return fdata;
}
function lineFormat2(ele) {
    let fdata = (ele instanceof HTMLElement) ? ele.innerHTML : ele;
    
    fdata = fdata.split("\n").filter(l => l).map(
        line => {
            line = line.replace(/  /g, '&nbsp;&nbsp;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
            return `<p>${ line }</p>`
        }
    ).join('').replaceAll('</ul><ul>','');
    
    if (ele instanceof HTMLElement) {
        ele.classList.remove('auto-format');
        ele.innerHTML = fdata;
        if (ele.classList.length == 0) { ele.removeAttribute("class"); }
    }
    else {
        return fdata;
    }
}

function init() {
    setTimeout(() => { HTML.style.removeProperty("opacity"); HTML.classList.add("animate"); }, 250);
    
    loadBody(); /* <-- path to interpreter() */
    rightMenuSetup();
    setupLightswitch();
    tocSetup();
    
    Array.from(document.querySelectorAll(".auto-format")).forEach(a => lineFormat(a));
    Array.from(document.querySelectorAll(".auto-format-2")).forEach(a => lineFormat2(a));
    Array.from(document.querySelectorAll(".seconds")).forEach(a => a.innerHTML = unwrapSeconds(a.innerHTML));
    Array.from(document.querySelectorAll(".age-from")).forEach(a => a.innerHTML = `<span title="Update to date based on birthday: ${ a.innerHTML }">${ ageFromISO(a.innerHTML) }</span>`);
    Array.from(document.querySelectorAll(".current-year")).forEach(a => a.innerHTML = new Date().getFullYear());

    // document.querySelectorAll(".pages-index.articles").forEach(vi => vi.insertAdjacentHTML("beforeend", articlesList.join('')));
    // document.querySelectorAll(".video-index").forEach(vi => vi.insertAdjacentHTML("beforeend", videoElements.join('')));

    if (document.title == "") { document.title = "Iris Embury"; }
    else if (!document.title.endsWith("Iris Embury")) { document.title += " | Iris Embury"; }
}

function dateFromISO(datestring) {
    /* this converts ISO 8601 date format (YYYYMMDD) into YYYY Month D */
    /* mode 0 = raw datestring return, mode 1 = time element */
    let input = datestring.replace(/\D/g, "")
    if (input.length == 8) {
        const iso = input.substring(0,4) + "-" + input.substring(4,6) + "-" + input.substring(6,8);
        let [year,month,day] = iso.split("-").map(Number);
        if (month >= 1 && month <= 12) {
            let monthLong = { 1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "August", 9: "September", 10: "October", 11: "November", 12: "December" }[month];
            let monthShort = { 1: "Jan", 2: "Feb", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "Aug", 9: "Sept", 10: "Oct", 11: "Nov", 12: "Dec" }[month];
            
            datestring = `<time title="ISO: ${iso}" datetime="${iso}">${monthShort} ${day}, ${year}</time>`;
        }
    }
    /* if anything fails, just return the value that was passed unaltered */
    return datestring;
}
function scrollToTop() {
    window.scrollTo({ top: 0 });
    history.replaceState(null, "", window.location.pathname);
    document.getElementById("toc")?.scrollTo({ behavior: "smooth", top: 0 })
}

function externalDomainParse(string_in, mode = 0, separator = ":") {
    /* 0 = link, 1 = tag, 3 = tag with icon */
    let [sitename, id] = string_in.trim().split(separator, 2);
    let ans = {
        'youtube': [
            `https://youtu.be/${id}`,
            `<a class="external-link youtube-link" href="https://youtu.be/${id}" title="https://youtu.be/${id}">YouTube</a>`,
            `<a class="external-link youtube-link" href="https://youtu.be/${id}" title="https://youtu.be/${id}"><span class="nowrap"><span class="youtube-logo inline-icon"></span><span class="link-text">YouTube</span></span></a>`
        ],
        'tumblr': [
            `https://irisembury.tumblr.com/post/${id}`,
            `<a class="external-link tumblr-link" href="https://irisembury.tumblr.com/post/${id}" title="https://irisembury.tumblr.com/post/${id}">Tumblr</a>`,
            `<a class="external-link tumblr-link" href="https://irisembury.tumblr.com/post/${id}" title="https://irisembury.tumblr.com/post/${id}"><span class="nowrap"><span class="tumblr-logo inline-icon"></span><span class="link-text">Tumblr</span></span></a>`
        ],
        'substack': [
            `https://irisembury.substack.com/p/${id}`,
            `<a class="external-link substack-link" href="https://irisembury.substack.com/p/${id}" title="https://irisembury.substack.com/p/${id}">Substack</a>`,
            `<a class="external-link substack-link" href="https://irisembury.substack.com/p/${id}" title="https://irisembury.substack.com/p/${id}"><span class="nowrap"><span class="substack-logo inline-icon"></span><span class="link-text">Substack</span></span></a>`
        ],
        'patreon': [
            `https://www.patreon.com/posts/${id}`,
            `<a class="external-link patreon-link" href="https://www.patreon.com/posts/${id}" title="https://www.patreon.com/posts/${id}">Patreon</a>`,
            `<a class="external-link patreon-link" href="https://www.patreon.com/posts/${id}" title="https://www.patreon.com/posts/${id}"><span class="nowrap"><span class="patreon-logo inline-icon"></span><span class="link-text">Patreon</span></span></a>`
        ],
        'medium': [
            `https://medium.com/@irisembury/${id}`,
            `<a class="external-link medium-link" href="https://medium.com/@irisembury/${id}" title="https://medium.com/@irisembury/${id}">Medium</a>`,
            `<a class="external-link medium-link" href="https://medium.com/@irisembury/${id}" title="https://medium.com/@irisembury/${id}"><span class="nowrap"><span class="medium-logo inline-icon"></span><span class="link-text">Medium</span></span></a>`
        ]
    }
    if (ans[sitename] && ans[sitename][mode]) {
        return ans[sitename][mode];
    }
    console.error('externalDomainParse: ' + sitename + ', ' + mode + ' (' + string_in + ')')
    return '';
}
function parseObj(entry, ...requiredFields) {
    entry = entry.trim().replaceAll('---','\u2014').replaceAll('--','\u2013').replaceAll("\"", "&quot;");
    const obj = { };
    entry.split("|").forEach(cell => {
        const colon = cell.indexOf(":");
        if (colon != -1) {
            const key = cell.substring(0, colon).trim();
            const value = cell.substring(colon + 1).trim();
            obj[key] = value;
        } else {
            console.error(`parseObj: "${ entry }"`);
        }
    });
    requiredFields.forEach(r => { if (!Object.hasOwn(obj,r)) { obj[r] = ""; } });
    return obj;
}
/*
    if (a.innerText == '#' && a.href.indexOf("?t=") != -1) {
        a.innerHTML = a.innerHTML.substring(1);
        a.insertAdjacentHTML("afterbegin", unwrapSeconds(a.href.substring(a.href.indexOf("?t=") + 3)));
    }
*/
function linkParse(chunk) {
    /* First: [this](https://example.com) format: */
    chunk = chunk.replace(/\[([^[\]\r\n]+)\]\("((?:\\.|[^"\\])*)"\)/g, (match, displayText, linkUrl) => {
        /* required format: strictly [text]("link") */
        
        displayText = displayText.trim();
        if (!linkUrl.startsWith('http') && (linkUrl.endsWith(".png") || linkUrl.endsWith(".jpg") || linkUrl.endsWith(".jpeg"))) {
            let lastSpace = displayText.lastIndexOf(' ') + 1;
            return `<a onclick="setLightbox('${ linkUrl}')" class="pseudo-link" title="View in gallery: ${ linkUrl.split("/").slice(-1).join('') }">${ displayText.substring(0, lastSpace) + displayText.substring(lastSpace) }<span class="nowrap"><span class="inline-icon lightbox-link"></span></a>`
        }
        if (displayText == '') {
            return `<a class="link-icon label-external" href="${ linkUrl }" title="${ linkUrl }"><span class="inline-icon link-icon"></span></a>`;
        }
        else if (linkUrl.startsWith('http')) {
            const icon = siteIcons[Object.keys(siteIcons).find(site => linkUrl.includes(site))];
            if (displayText == '#' && linkUrl.indexOf("?t=" != -1)) {
                displayText = unwrapSeconds(linkUrl.substring(linkUrl.indexOf("?t=") + 3));
            }
            if (icon) {
                displayText += `<span class="nowrap"><span class="${ icon } inline-icon"></span></span>`;
            }
        }
        return `<a href="${ linkUrl }" title="${ linkUrl }">${ displayText }</a>`;
    });
    /*  */
    chunk = chunk.replace(/(?<=^|\s)(https?:\/\/[^\s<$]+)/g, (match, linkUrl) => {
        let linkAfter = "";
        if (/[.,?!;]$/.test(linkUrl)) {
            linkAfter = linkUrl.at(-1);
            linkUrl = linkUrl.slice(0, -1);
        }
        let displayText = linkUrl;
        const icon = siteIcons[Object.keys(siteIcons).find(site => linkUrl.includes(site))];
        if (icon) {
            displayText += '<span class="nowrap"><span class="' + icon + ' inline-icon"></span></span>';
        }
        return `<a href="${ linkUrl }" title="${ linkUrl }">${ displayText }</a>${ linkAfter }`;
    });
    return chunk;
}
function unwrapSeconds(secArg) {
    let secQ = parseInt(secArg);
    if (isNaN(secQ)) return secArg;
    
    let seconds = secQ % 60; // remainder
    if ((seconds + "").length == 1) {
        seconds = '0' + seconds; // e.g. 8 -> 08
    }
    if (secQ < 60) { // e.g. 08 -> 0:08, 40 -> 0:40
        return '0:' + seconds;
    }
    secQ -= (secQ % 60); // remove remainder seconds
    secQ /= 60; // convert from seconds to minutes
    let minutes = secQ % 60; // remove minutes above 60
    if (secQ < 60) {
        return minutes + ':' + seconds;
    }
    if ((minutes + "").length == 1) {
        minutes = '0' + minutes;
    }
    secQ -= (secQ % 60); // remove remainder minutes
    let hours = secQ / 60; // convert from minutes to hours
    return hours + ':' + minutes + ':' + seconds;
}
function ageFromISO(argDate) {
    argDate = argDate.replace(/\D/g, "");
    if (argDate.length < 8) {
        return "?";
    }
    const entryYear  = parseInt(argDate.substring(0, 4)); // YYYY---- 
    const entryMonth = parseInt(argDate.substring(4, 6)); // ----MM--
    const entryDay   = parseInt(argDate.substring(6, 8)); // ------DD
    if (entryMonth > 12 || entryDay > 31) {
        return "?";
    }
    const todaysDate = new Date();
    let age = todaysDate.getFullYear() - entryYear;
    
    if (todaysDate.getMonth() + 1 < entryMonth) {
        age -= 1;
    }
    else if (todaysDate.getMonth() + 1 == entryMonth && todaysDate.getDate() + 1 <= entryDay) {
        age -= 1;
    }
    return age;
}
function getRootPath() {
    let path = window.location.pathname;
    if (path.endsWith("index.html")) {
        path = path.slice(0, -10);
    }
    while (path.endsWith("/")) {
        path = path.slice(0, -1);
    }
    path = path.substring(path.indexOf("irisembury"));
    path = path.replace(/[^/]/g,'');
    return '../'.repeat(path.length);
}
function getDomain() {
    let path = window.location.pathname;
    if (path.endsWith("index.html")) {
        path = path.slice(0, -10);
    }
    while (path.endsWith("/")) {
        path = path.slice(0, -1);
    }
    let lastSlash = path.lastIndexOf("/");
    if (lastSlash == -1) {
        console.error("Wait no this should be impossible");
        return "";
    }
    return path.substring(lastSlash + 1);
}
function autoFormat(_string) {
    if (!_string) return _string;
    _string = _string.replaceAll("\\[", "&#91;").replaceAll("\\]", "&#93;");
    _string = linkParse(_string.trim());
    let output = "";
    while (true) {
        const openTag = _string.indexOf("<");
        const closeTag = _string.substring(openTag).indexOf(">") + openTag;
        if (openTag == -1 || closeTag - openTag == -1) { break; }
        output += afAux(_string.slice(0, openTag + 1)) + _string.slice(openTag + 1, closeTag);
        _string = _string.substring(closeTag);
    }
    output = output + afAux(_string)
    output = output.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\{([^:}]+):([^}]+)\}/g, '<span class="$1">$2</span>').replace(/\{([^}]+)\}/g, '<span class="$1"></span>');
    return output;
}
function afAux(str_in) {
    //curly quotes, dashes
    if (str_in.indexOf("'") != -1 || str_in.indexOf('"') != -1) {
        str_in = str_in.replaceAll(/ '(\d{2}\D)/g, " &rsquo;$1")
            .replaceAll(/ '(cause|Cause)/g, " &rsquo;$1")
            .replaceAll(/ '(em[,\.\? !])/g, " &rsquo;$1")
            .replaceAll(/(>|^| |\()'/g, "$1&lsquo;")
            .replaceAll(/(\*|>|-)'(\w)/g, "$1&lsquo;$2")
            .replaceAll(/'/g, "&rsquo;")
            .replaceAll(/(>|^| |\()"/g, "$1&ldquo;")
            .replaceAll(/(\*|>|-)"(\w)/g, "$1&ldquo;$2")
            .replaceAll(/" /g, "&rdquo; ")
            .replaceAll(/"/g, "<span class='rdquo'>&rdquo;</span>")
    }
    return str_in.replaceAll("---", '&mdash;').replaceAll("--", "&ndash;");
}
function tokenizeByWordChar(stringData) {
    const result = [];
    while (stringData.length > 0) {
        let point = stringData.search( /[a-zA-Z0-9_$]/.test(stringData[0]) ? /[^a-zA-Z0-9_$]/ : /[a-zA-Z0-9_$]/ );
        if (point == -1) {
            result.push(stringData);
            break;
        }
        result.push(stringData.substring(0, point));
        stringData = stringData.substring(point);
    }
    return result;
}
function colorizeKeywords(stringInput, syntaxClass, customKeywords) {
    return tokenizeByWordChar(stringInput).map(word => {
        if (KEYWORDS[syntaxClass] && KEYWORDS[syntaxClass].split(" ").includes(word)) {
            return `<span class="code-keyword">${ word }</span>`;
        }
        else if (customKeywords && customKeywords.includes(word)) {
            return `<span class="code-cust-keyword">${ word }</span>`;
        }
        else if (/^\d+$/.test(word)) {
            return `<span class="code-number">${ word }</span>`;
        }
        return word;
    }).join("");
}
function syntaxHighlight(stringInput, syntaxClass, customKeywords) {
    let output = "";
    /* strings in code: */
    stringInput = stringInput.replace(/"(.+?)"/g, "<span class=\"code-string\">\"$1\"</span>")
    /* this finds code keywords, while ignoring html tags: */
    while (true) {
        const openTag = stringInput.indexOf("<");
        const closeTag = stringInput.indexOf(">");
        if (openTag == -1 || closeTag == -1) {
            break;
        }
        let display_text = stringInput.substring(0, openTag);
        let tag_and_attributes = stringInput.substring(openTag, closeTag + 1);
        output += colorizeKeywords(display_text, syntaxClass, customKeywords);
        output += tag_and_attributes;
        stringInput = stringInput.substring(closeTag + 1);
    }
    output += colorizeKeywords(stringInput, syntaxClass, customKeywords);
    /* line comment: */
    output = output.replace(/(\/\/.*)/, "<span class=\"code-comment\">$1</span>").replace(/(#.*)/, "<span class=\"code-macro\">$1</span>")
    return output;
}
function codeSanitize(chunk) {
    return chunk.replace(/`(.+?)`/g, csAux);
}
function csAux(match, captured) {
    return `<code>${ captured.replaceAll("\"", "&quot;").replaceAll("'", "&apos;").replaceAll("-", "&hyphen;").replaceAll("(", "&lpar;").replaceAll(")", "&rpar;").replaceAll("[", "&lbrack;").replaceAll("]", "&rbrack;").replaceAll("*", "&ast;").replaceAll("\n", "<br>") }</code>`;
}
function setLightbox(action) {
    if (action instanceof HTMLElement) {
        document.querySelector(".lightbox").classList.remove("hidden");
        let img = document.querySelector(".lightbox .lb-img-wrapper img")
        img.src = action.src;
        img.alt = action.alt;
        if (action.title != "Click to expand") img.title = action.title;
        document.querySelector(".lightbox .lb-top-left p").innerHTML = `This image: <a href="${ action.src }">${ action.src.split("/").slice(-1).join("").replaceAll("%20", "&nbsp;") }</a>`;
        document.querySelector(".lightbox .lb-caption-panel p").innerHTML = action.alt;
    }
    else if (typeof action == "string") {
        if (action == "close") {
            document.querySelector(".lightbox").classList.add("hidden");
        }
        else {
            document.querySelector(".lightbox").classList.remove("hidden");
            let fileName = action.split("/").slice(-1).join("").replaceAll("%20", "&nbsp;");
            document.querySelector(".lightbox .lb-top-left p").innerHTML = `This image: <a href="${ action }">${ fileName }</a>`;
            let img = document.querySelector(".lightbox .lb-img-wrapper img");
            img.src = action;
            img.alt = action;
            delete img.title;
            document.querySelector(".lightbox .lb-caption-panel p").innerHTML = fileName + " (no description)";
        }
    }
}
function fileBox(chunk) {
    chunk = chunk.split("\n").slice(1).map(
        row => {
            row = parseObj(row,"src","name","icon");
            row.name = row.name || row.src.split("/").slice(-1).join("");
            row.icon = row.icon ||'pdf';
            return `<figure>
                <a target="_blank" title="${ row.src.split("/").slice(-1).join("") }" href="${ row.src }" class="${ row.icon }"></a>
                <figcaption>
                    <a target="_blank" title="${ row.src.split("/").slice(-1).join("") }" href="${ row.src }">${ row.name }</a>
                </figcaption>
            </figure>`;
        }
    )
    return `<div class="file-box">${ chunk.join('') }</div>`;
}
let galleryNum = 1;
function autoGallery(chunk) {
    const classes = ["gallery"];
    const rows = chunk.split("\n").filter(n => n);
    
    let firstRow='', maxHeight='', style='';
    
    if (maxHeight) {
        let gstyclass = '.gallery-style-'+galleryNum;
        classes.push(gstyclass);
        style = `<style> .${ gstyclass } img { max-height: ${ maxHeight } } </style>`;
        galleryNum += 1;
    }
    
    if (rows[0].startsWith("!images")) {
        firstRow = rows.shift().split(" ").slice(1);
        if (firstRow) {
            maxHeight = firstRow.find(r => /^\d+$/.test(r));
            firstRow.forEach(c => {if (!/^\d+$/.test(c)) classes.push(c)});
        }
    }
    
    let gWidth = 1;
    if (rows.length == 2) {
        gWidth = 2;
    }
    if ([3,5,6].includes(rows.length)) {
        gWidth = 3;
    }
    else if (rows.length >= 4) {
        gWidth = 4;
    }
    
    classes.push('gal-' + gWidth)
    
    /*
        default sizing based on number of children:
        
        1 -- just centre, allow full-width
        
              . O----------------------------------------------O .
              . |                                              | .
              . |                        AA                    | .
              . |                                              | .
              . O----------------------------------------------O .
        
        2 -- sized like 3-width, can't fill whole space
        
              .      O--------------O      O--------------O      .
              .      |              |      |              |      .
              .      |      AA      |      |      BB      |      .
              .      |              |      |              |      .
              .      O--------------O      O--------------O      .
        
        3 -- 1/3 width, to full
        
              . O--------------OO--------------OO--------------O .
              . |              ||              ||              | .
              . |      AA      ||      BB      ||      CC      | .
              . |              ||              ||              | .
              . O--------------OO--------------OO--------------O .
        
        4 -- 1/4 width, to full
        
              . O----------OO----------OO----------OO----------O .
              . |          ||          ||          ||          | .
              . |    AA    ||    BB    ||    CC    ||    DD    | .
              . |          ||          ||          ||          | .
              . O----------OO----------OO----------OO----------O .
        
        5 -- split to 3 and 2
        
              . O--------------OO--------------OO--------------O .
              . |              ||              ||              | .
              . |      AA      ||      BB      ||      CC      | .
              . |              ||              ||              | .
              . O--------------OO--------------OO--------------O .
              .      O--------------O      O--------------O      .
              .      |              |      |              |      .
              .      |      DD      |      |      EE      |      .
              .      |              |      |              |      .
              .      O--------------O      O--------------O      .
        
        6 -- two rows of 3
        
              . O--------------OO--------------OO--------------O .
              . |              ||              ||              | .
              . |      AA      ||      BB      ||      CC      | .
              . |              ||              ||              | .
              . O--------------OO--------------OO--------------O .
              . |              ||              ||              | .
              . |      DD      ||      EE      ||      FF      | .
              . |              ||              ||              | .
              . O--------------OO--------------OO--------------O .
        
        7 or more -- max 25%-width each item, thus 4-wide rows
        
              . O----------OO----------OO----------OO----------O .
              . |          ||          ||          ||          | .
              . |    AA    ||    BB    ||    CC    ||    DD    | .
              . |          ||          ||          ||          | .
              . O----------OO----------OO----------OO----------O .
              .       O----------OO----------OO----------O       .
              .       |          ||          ||          |       .
              .       |    EE    ||    FF    ||    GG    |       .
              .       |          ||          ||          |       .
              .       O----------OO----------OO----------O       .
        
              . O----------OO----------OO----------OO----------O .
              . |          ||          ||          ||          | .
              . |    AA    ||    BB    ||    CC    ||    DD    | .
              . |          ||          ||          ||          | .
              . O----------OO----------OO----------OO----------O .
              . |          ||          ||          ||          | .
              . |    EE    ||    FF    ||    GG    ||    HH    | .
              . |          ||          ||          ||          | .
              . O----------OO----------OO----------OO----------O .
            
    */
    
    /*
        classes that do something here:
            .oar
                - "original aspect ratio"
                - by default, images in a gallery are styled to a uniform aspect ratio for consistency, but this will override that
            .contain
                - sets `object-fit: contain`
                - makes it so no aspect of the image gets cut off (but unless you also set .oar, this results in the object being inside a box with the designated aspect ratio, like a letterboxed movie)
            .float
                - sets `float: right` (and some other style changes)
                - changes the gallery to a vertical column that floats on the right side of the page
            .banner
                - for one child, sets image width to 100%
    */
    
    let gallery = `<div class="${ classes.join(' ') }">
        ${
            rows.map(row => {
                row = parseObj(row,'src','caption','alt','title');
                if (row.src == '') {
                    console.log('gallery: an item had no source');
                    return;
                }
                row.title = row.title || row.alt;
                row.alt = row.alt || row.caption;
                if (row.caption) {
                    row.caption = `<figcaption>${ autoFormat(row.caption.replaceAll('&quot;','"')) }</figcaption>`
                }
                return `<figure>
                            <img 
                                onerror="console.log('img src cannot be found'); this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22150%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22transparent%22/><text text-anchor=%22middle%22 dominant-baseline=%22middle%22 font-family=%22sans-serif%22 x=%2250%25%22 y=%2250%25%22 fill=%22%23888%22>image src error</text></svg>';" 
                                src="${ row.src }" 
                                title="${ row.title }" 
                                loading="lazy" 
                                onclick="setLightbox(this)"
                            >
                            ${ row.caption }
                        </figure>`.replace(/\n +/g,'')
            }).join('')
        }
    </div>`;
    return gallery + style;
}

function autoVideo(chunk) {
    let data = chunk.split("\n").slice(1)[0].split("|").map(c => c.trim());
    let fileUrl = data[0];
    let dot = fileUrl.indexOf(".");
    if (dot == -1) { return; }
    let fileType = fileUrl.substring(dot + 1);
    let maxHeight = (data.length == 2) ? data[1] : 300;
    return `<div class="auto-video"><video controls height="${ maxHeight }"><source src="${ fileUrl }" type="video/${ fileType }"></video></div>`;
}
function codeblock(chunk) {
    let lines = chunk.split("\n");
    let syntaxClass = "", customKeywords = [];
    let firstLine = lines.shift().substring("!codeblock".length).trim();
    if (firstLine) {
        let words = firstLine.split(" ");
        syntaxClass = words.shift();
        customKeywords = words;
    }
    if (syntaxClass) {
        lines = lines.map(line => syntaxHighlight(line, syntaxClass, customKeywords).replaceAll("\\\\", "&#92;").replaceAll("\\<","&lt;").replaceAll("\\>","&gt;"));
    }
    return `<div class="codeblock">${ lines.map(line => `<div>${ line }</div>`).join("") }</div>`;
}
function autoTable(chunk) {
    /*
        Anything given after "!table" becomes additional classes of the table.
        e.g.
        correct input:
        
        !table bold red
            -->
                <table class="autotable bold red"><tbod...
    */
    let classes = chunk.substring(0, chunk.indexOf('\n')).replace(/["']/g, '').split(" ");
    classes[0] = "auto-table";
    classes = classes.join(" ");
    
    const table = chunk.split(/\n(?! )/g).slice(1).map(
        (tableRow, rowIndex) => {
            tableRow = tableRow.replaceAll('\\|','&verbar;').split('|');
            tableRow = tableRow.map(
                (tableCell, cellIndex) => {
                    tableCell = tableCell.split('\n');
                    /*
                        This function (autoTable) has specific indenting rules:
                            * No indent on the line means it's a new row.
                            * If there's an indent on the line, it's continuing from the last cell in the previous row.
                            * If there's an indent of 8 or more on the line, it's also is a block quote.
                        
                        So for example:
                            row-1,cell-1 | row-1,cell-2
                                another paragraph that will go in row-1,cell-2
                                    text that will also go in row-1,cell-2 but as a blockquote element
                                still row-1,cell-2
                            row-2,cell-1 | row-2,cell-2
                        
                        The `chunk.split(/\n(?! )/g)` function above is important to make this work: it's splitting by new lines only if the character immediately after the new line isn't a space, meaning a new line that has indenting doesn't get broken into the next row and instead ends up being a continuation of the last cell in the previous row.
                        
                        A | will create a new cell regardless of where it appears within any line of input. To actually use a | in a table, just \| to escape it in the input.
                        
                        So first: is this a blockquote line? (8+ spaces)
                        If so, find the end of the blockquote -- i.e. search forward in the tableCell (where tableCell means the tableRow split by |) until you find the end of the blockquote (a line that doesn't have 8+ indent). Then join those lines and pass it to the autoIndent function, since this can just be handled normally (the same way as non-table input) at that point.
                    */
                    for (let i = 0; i < tableCell.length; i += 1) {
                        if (tableCell[i].startsWith(" ".repeat(8))) {
                            let j = i + 1;
                            while (j < tableCell.length) {
                                if (!tableCell[j].startsWith(" ".repeat(8))) {
                                    break;
                                }
                                j += 1;
                            }
                            tableCell[i] = autoIndent(tableCell.slice(i, j).join('\n'));
                            for (let k = i + 1; k < j; k += 1) {
                                tableCell[k] = "";
                            }
                            i = j - 1;
                        }
                        else {
                            /* ---- Not blockquote, apply trim(), proceed if something remains: ----*/
                            tableCell[i] = tableCell[i].trim();
                            if (tableCell[i]) {
                                /* ---- in-table image embed ---- */
                                if (tableCell[i].startsWith("!images")) {
                                    tableCell[i] = tableCell[i].substring("!images".length).trimStart();
                                    tableCell[i] = autoGallery('\n' + tableCell[i]);
                                }
                                /* ---- This is a list: ---- */
                                else if (tableCell[i].startsWith("* ") || tableCell[i].startsWith("- ")) {
                                    let j = i + 1;
                                    /* Similar logic as the blockquote loops above: when you find a list-formatted line, search ahead to find the end of the list. */
                                    while (j < tableCell.length) {
                                        if (tableCell[j].startsWith(" ".repeat(8))) {
                                            break;
                                        }
                                        tableCell[j] = tableCell[j].trimStart();
                                        if (!(tableCell[j].startsWith("* ") || tableCell[j].startsWith("- "))) {
                                            break;
                                        }
                                        j += 1;
                                    }
                                    tableCell[i] = `<ul>${ tableCell.slice(i, j).map(c => `<li>${ autoFormat(c.substring(1).trimStart()) }</li>`).join('') }</ul>`;
                                    for (let k = i + 1; k < j; k += 1) {
                                        tableCell[k] = "";
                                    }
                                    i = j - 1;
                                }
                                /* ---- Paragraph: ---- */
                                else {
                                    
                                    if (tableCell[i].startsWith(".") && !tableCell[i].startsWith("..")) {
                                        tableCell[i] = `<p class="fine">${ autoFormat(tableCell[i].substring(1).trimStart()) }</p>`;
                                    }
                                    else {
                                        tableCell[i]= `<p>${ autoFormat(tableCell[i]) }</p>`;
                                    }
                                
                                }
                            }
                        }
                    }
                    return `<td class="cell col-${ cellIndex + 1 } col-${ cellIndex % 2 ? 'even' : 'odd' }"><div>${ tableCell.join('') }</div></td>`;
                }
            )
            return `<tr class="row row-${ rowIndex + 1 } row-${ rowIndex % 2 ? 'even' : 'odd' }">${ tableRow.join('') }</tr>`;
        }
    ).join('')
    
    return `<div class="table-wrapper"><table class="${ classes }"><tbody>${ table }</tbody></table></div>`;
}

function autoList(chunk, isFine_ = false) {
    const closeTags = [];
    let prevIndent = -1;
    const list = chunk.split("\n").map(
        li => {
            const initpad = li.match(/^ */)[0].length;
            li = li.substring(initpad);
            const indent = Math.floor(initpad * 0.25);
            const liType = /^[\*\-] /.test(li) ?"ul" :(/^\d+\. /.test(li) ? "ol" : "none");
            const listType = (liType =="ol") ?"ol" :"ul";
            let startNum = (liType =="ol") ?li.substring(0, li.indexOf(".")) :1;
            li = (liType) == "none" ? li.trimStart() :li.substring(li.indexOf(" ")).trimStart();
            li = autoFormat(li);
            if (liType =='none') {
                if (li.startsWith("#")) { li = '<blockquote class="auto-indent"><div class="text-block">' + li.slice(1).trimStart() + '</div></blockquote>\n' }
                if (li.startsWith(".") && !startsWith("..")) { li = '<div class="fine">' + li.slice(1).trimStart() + '</div>\n' }
                else { li = '<div class="text-block">' + li + '</div>\n'; }
            } else { li = '<li class="text-block">' + li + '</li>' };
            li = " ".repeat(indent * 4) + li;
            if (indent > prevIndent) {
                li = " ".repeat(indent * 4) + "<" + listType + (liType =="ol" ?' start="'+startNum+'"' :'') + ">\n" + li;
                closeTags.push(" ".repeat(indent * 4) + "</"+ listType +">\n");
            } else if (indent < prevIndent) {
                li = closeTags.splice(-(prevIndent - indent)).reverse().join('') + li;
            }
            prevIndent = indent;
            return li;
        }
    ).join("") + closeTags.join("");
    let output = list.substring(0, 3) + ' class="auto-list' + (isFine_?' fine':'') + '"' + list.substring(3);
    return output;
}
function autoIndent(chunk) {
    const blockquote = chunk.split("\n").map(
        line => {
            line = line.trim();
            if (line == '') return '';
            if (line === "---") {
                line = "<br>";
            }
            if (line === "---") {
                line = "<br>";
            }
            else if (line.startsWith("---")) {
                line = '<p class="attribution">' + line + '</p>';
            }
            else if (line.startsWith(".") && !line.startsWith("..")) {
                line = '<p class="fine">' + line.substring(1).trimStart() + '</p>';
            }
            else {
                line = '<p>' + line + '</p>';
            }
            return autoFormat(line);
        }
    ).join('');
    return `<blockquote class="auto-indent">${ blockquote }</blockquote>`
}
function autoHeading(chunk) {
    let number = chunk.indexOf(" ");
    let heading = chunk.slice(number + 1).trim();
    if (number > 4) {
        number = 4;
    }
    const tag = 'h' + number;
    const id = heading.replaceAll(' ','_').replace(/[^a-zA-z0-9-_]/g,'').replace(/-+/g,'-');
    
    heading = autoFormat(heading);
    return `<${ tag } id="${ id }"${ number == 4 ? '' : ' class="for-toc"'}>${ heading }</${ tag }>`;
}
function tocUpdate() {
    if (!canTocUpdate) { return; }
    if (HTML.classList.contains("hide-toc")) { return; }
    canTocUpdate = false;
    setTimeout(() => {
        canTocUpdate = true;
        tocUpdate_();
    }, 500);
    tocUpdate_();
}
function tocUpdate_() {
    let currentHeading = -1;
    for (let heading = 0; heading < pageHeadings.length; heading += 1) {
        let elementDistanceFromPageTop = window.scrollY + pageHeadings[heading].getBoundingClientRect().top;
        if (pageYOffset < elementDistanceFromPageTop - (0.475 * window.innerHeight)) {
            break;
        }
        currentHeading = heading;
    }
    if (currentHeading != tocLastHeading) {
        rowsInToc.forEach( (row, n) => {
            if (n == currentHeading && n > 0) {
                row.classList.add("active-heading");
            }
            else {
                row.classList.remove("active-heading");
            }
        })
    }
    tocLastHeading = currentHeading;
}
function setupLightswitch() {
    const lightswitch = document.getElementById("lightswitch");
    if (!lightswitch) { console.error("couldn't find #lightswitch"); }
    if (lightswitch) {
        let scheme = (localStorage.getItem("css-color-scheme") == "dark" ?"dark" :"light");
        lightswitch.checked = (scheme == "dark");
        HTML.style.colorScheme = scheme;
        HTML.classList.toggle("dark", scheme == "dark");
        lightswitch.addEventListener("change", function() {
            let val = this.checked ?"dark" :"light";
            localStorage.setItem("css-color-scheme", val);
            HTML.style.colorScheme = val;
            HTML.classList.toggle("dark", this.checked);
        })
    }
}
function rightMenuSetup() {
    Array.from(document.querySelectorAll(".slide-checkbox.auto")).forEach(
        c => {
            if (localStorage.getItem(c.id) == "true") {
                c.checked = true;
                HTML.classList.toggle(c.id, c.checked);
            }
            c.addEventListener("change", function() {
                localStorage.setItem(c.id, c.checked);
                HTML.classList.toggle(c.id, c.checked);
                tocUpdate();
            });
        }
    )
    const _menu_ = document.querySelector(".menu");
    function rightMenuToggle(option) {
        if (option == "open") {
            _menu_.classList.add("open");
        }
        else if (option == "close") {
            _menu_.classList.remove("open");
        }
        else {
            rightMenuToggle(!_menu_.classList.contains("open") ? "open" : "close");
        }
    }
    const gear_ = document.querySelector(".gear");
    const toc_btn_ = document.querySelector(".toc-btn");
    
    gear_?.addEventListener("click", rightMenuToggle);
    
    if (gear_ && toc_btn_) {
        window.addEventListener("click", function(e) {
            if (!_menu_.contains(e.target) && !gear_.contains(e.target)) {
                rightMenuToggle("close");
            }
            if (!tocElement?.contains(e.target) && !toc_btn_.contains(e.target)) {
                tocHide();
            }
        })
    }
    else if (gear_) {
        window.addEventListener("click", function(e) {
            if (!_menu_.contains(e.target) && !gear_.contains(e.target)) {
                rightMenuToggle("close");
            }
        })
    }
    window.addEventListener("keydown", function(e) {
        if (e.key === "Escape") {
            rightMenuToggle("close");
            setLightbox("close");
            tocHide();
        }
        else if (e.key === "Home") {
            scrollToTop();
        }
    })
}
function tocToggle() {
    tocElement?.classList.toggle("attach", !tocElement.classList.contains("attach"));
}
function tocHide() {
    tocElement?.classList.remove("attach");
}
function tocSetup() {
    const page_ = document.getElementById("page");
    if (page_ && loadToc) {
        pageHeadings = Array.from(document.getElementsByClassName("for-toc"));
        pageHeadings.forEach(h => { h.classList.remove("for-toc"); if (h.classList.length == 0) { h.removeAttribute('class'); } });
        if (pageHeadings.length < 3) { return; }
        page_.insertAdjacentHTML("afterbegin",`<nav class="toc"></nav>`);
        page_.insertAdjacentHTML("beforeend",`<div class="page-spacer"></div>`);
        tocElement = document.querySelector(".toc");
        tocElement.innerHTML = '<div class="toc-title">This page contents</div><div class="toc-row"><a class="pseudo-link" onclick="scrollToTop()">(Top)</a></div>' + pageHeadings.slice(1).map( heading => `<div class="toc-row ${ heading.tagName.toLowerCase() }"><a href="#${ heading.id }">${ heading.innerHTML }</a></div>` ).join('');
        tocElement.scrollTo({ behavior: "instant", top: 0 })
        rowsInToc = Array.from(tocElement.getElementsByClassName("toc-row"));
        window.addEventListener("scroll", tocUpdate);
        tocUpdate();
    }
}
function interpreter(argValue) {
    if (argValue instanceof Node) {
        argValue.innerHTML = interpreter(argValue.innerHTML);
        return;
    }
    if (!argValue) return;
    let input = argValue.replace(/\n\n+/g, "\n\n").replace(/\r/g, "").replace(/\t/g, "    ").replace("\\\\", "&#92;").replaceAll("\\*", "&#42;").replaceAll('\\"', "&#34;").replaceAll("\\'", "&#39;").replaceAll("\\|", "&#124;").replaceAll("\\(", "&#40;").replaceAll("\\)", "&#41;").replaceAll("\\^", "&#94;").replaceAll("\\`", "&#96;").replaceAll("\\:", "&#58;").replaceAll("\\-","&hyphen;").replaceAll("\\.", "&#46;").trim().split("\n\n");
    input = input.map( chunk => {
        if (chunk.startsWith("//")) { return ""; }
        if (chunk.startsWith("<") && !chunk.startsWith("<a")) { return chunk; }
        if (chunk == "---") { return "<hr>"; }
        if (chunk == "***") { return '<div class="dinkus"></div>'; }
        if (/^#{1,6} /.test(chunk)) { return autoHeading(chunk); }
        if (chunk.startsWith("!articletop")) { return articleTop(chunk); }
        if (chunk.startsWith("!images")) { return autoGallery(chunk); }
        if (chunk.startsWith("!files")) { return fileBox(chunk); }
        if (chunk.startsWith("!video")) { return autoVideo(chunk); }
        chunk = codeSanitize(chunk);
        if (chunk.startsWith("!codeblock")) { return codeblock(chunk) ; }
        if (chunk.startsWith("!table")) { return autoTable(chunk); }
        if (chunk.startsWith("    ")) { return autoIndent(chunk); }
        let isFine = (chunk.startsWith(".") && !chunk.startsWith(".."));
        if (isFine) { chunk = chunk.slice(1).trimStart(); }
        if (chunk.startsWith("!list")) { chunk = autoList(chunk.substring(chunk.indexOf('\n') + 1)); }
        if (chunk.startsWith("-- ")) {
            return '<ul class="auto-list condensed">' + chunk.split("\n").map(l => '<li class="text-block">' + autoFormat(l.replace(/^\-\- /,'').trim()) + '</li>').join('') + '</ul>'
        }
        else if (/^[\*\-] /.test(chunk) || /^\d+\. /.test(chunk)) {
            chunk = autoList(chunk,isFine);
        }
        else {
            if (isFine) {
                chunk = `<p class="fine">${ autoFormat(chunk).replaceAll('  \n','<br>').replaceAll("...", "\u2026") }</p>`;
            }
            else {
                chunk = `<p>${ autoFormat(chunk).replaceAll('  \n','<br>').replaceAll("...", "\u2026") }</p>`;
            }
        }
        return chunk;
    })
    return input.join('');
}
function loadBody() {
    let rootpath = getRootPath();
    document.body.insertAdjacentHTML("afterbegin", `
        <header class="page-header">
            <div class="header__box">
                <a class="header__name" href="${ rootpath }index.html">Iris Embury</a>
                <a class="header__btn" href="${ rootpath+'?tab=text' }">Documents</a>
                <a class="header__btn" href="${ rootpath+'?tab=videos' }">Videos</a>
                <a class="header__btn" href="${ rootpath+'?tab=about' }">About Me</a>
            </div>
        </header>
        <div class="gear"><svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24"><path fill="currentcolor" d="M13.85 22.25h-3.7c-.74 0-1.36-.54-1.45-1.27l-.27-1.89c-.27-.14-.53-.29-.79-.46l-1.8.72c-.7.26-1.47-.03-1.81-.65L2.2 15.53c-.35-.66-.2-1.44.36-1.88l1.53-1.19c-.01-.15-.02-.3-.02-.46 0-.15.01-.31.02-.46l-1.52-1.19c-.59-.45-.74-1.26-.37-1.88l1.85-3.19c.34-.62 1.11-.9 1.79-.63l1.81.73c.26-.17.52-.32.78-.46l.27-1.91c.09-.7.71-1.25 1.44-1.25h3.7c.74 0 1.36.54 1.45 1.27l.27 1.89c.27.14.53.29.79.46l1.8-.72c.71-.26 1.48.03 1.82.65l1.84 3.18c.36.66.2 1.44-.36 1.88l-1.52 1.19c.01.15.02.3.02.46s-.01.31-.02.46l1.52 1.19c.56.45.72 1.23.37 1.86l-1.86 3.22c-.34.62-1.11.9-1.8.63l-1.8-.72c-.26.17-.52.32-.78.46l-.27 1.91c-.1.68-.72 1.22-1.46 1.22zm-3.23-2h2.76l.37-2.55.53-.22c.44-.18.88-.44 1.34-.78l.45-.34 2.38.96 1.38-2.4-2.03-1.58.07-.56c.03-.26.06-.51.06-.78s-.03-.53-.06-.78l-.07-.56 2.03-1.58-1.39-2.4-2.39.96-.45-.35c-.42-.32-.87-.58-1.33-.77l-.52-.22-.37-2.55h-2.76l-.37 2.55-.53.21c-.44.19-.88.44-1.34.79l-.45.33-2.38-.95-1.39 2.39 2.03 1.58-.07.56a7 7 0 0 0-.06.79c0 .26.02.53.06.78l.07.56-2.03 1.58 1.38 2.4 2.39-.96.45.35c.43.33.86.58 1.33.77l.53.22.38 2.55z"></path><circle fill="currentcolor" cx="12" cy="12" r="3.5"></circle></svg></div>
        <div class="menu">
            <div class="grid">
                <h3>Display:</h3>
                <div class="grid">
                    <div><label for="lightswitch">Dark mode:</label><input type="checkbox" class="slide-checkbox" id="lightswitch"></div>
                </div>
            </div>
            <div class="grid">
                <h3>Text formatting:</h3>
                <div class="grid">
                    <div><label for="indent-text">Indent paragraphs:</label><input type="checkbox" class="slide-checkbox formatting auto" id="indent-text"></div>
                    <div><label for="justify-text">Justify text:</label><input type="checkbox" class="slide-checkbox formatting auto" id="justify-text"></div>
                    <div><label for="reduce-margins">Reduce vertical margins:</label><input type="checkbox" class="slide-checkbox auto" id="reduce-margins"></div>
                </div>
            </div>
            <div>
                <div class="text-right grey-8"><span class="pseudo-link" onclick="localStorage.clear(); document.querySelector('.menu')?.classList.remove('open'); document.querySelectorAll('.menu input').forEach(x => { if (x.checked) x.click() });">restore defaults</span></div>
            </div>
        </div>
        <div class="toc-btn" onclick="tocToggle()" title="Table of Contents"><svg xmlns="http://www.w3.org/2000/svg" fill="currentcolor" width="20" height="20" viewBox="0 0 20 20"><path d="M3 16H1v-2h2zm16 0H5v-2h14zM3 11H1V9h2zm16 0H5V9h14zM3 6H1V4h2zm16 0H5V4h14z"/></svg></div>
        `);
    const page = document.getElementById("page");
    if (page) {
        page.innerHTML = `
            <article class="article">
                <div class="article__body">
                    ${ page.innerHTML }
                </div>
            </article>`;
        interpreter(page.querySelector('.article__body'));
        page.insertAdjacentHTML("afterend",`
            <footer class="page-footer__main">
                <div class="page-footer__links">
                    <p>Find, join, and follow me in other places</p>
                    <div class="icons label-external">
                        <a href="https://youtube.com/channel/UCXadODjAtT72eYW6xCGyuUA/videos"><span class="inline-icon youtube-logo"></span></a>
                        <a href="https://x.com/irisembury"><span class="inline-icon twitter-logo"></span></a>
                        <a href="https://irisembury.substack.com"><span class="inline-icon substack-logo"></span></a>
                        <a href="https://discord.com/invite/aK83BPKQ5G"><span class="inline-icon discord-logo"></span></a>
                        <a href="https://irisembury.tumblr.com/"><span class="inline-icon tumblr-logo"></span></a>
                        <a href="https://www.patreon.com/cw/irisembury"><span class="inline-icon patreon-logo"></span></a>
                    </div>
                </div>
                <div class="page-footer__about">
                    <p>This page is hosted via <a href="https://github.com/irisembury/irisembury.github.io">GitHub</a>. I have no association with any other person or organization. Aspects of this site might not load perfectly if you're on mobile. For general inquiry: contact@irisembury.com</p>
                </div>
            </footer>`);
    }
    document.body.insertAdjacentHTML("beforeend", `<div class="lightbox hidden">
            <div class="lb-top-left"><p></p></div>
            <div class="lb-img-wrapper" onclick="setLightbox('close')"><img></div>
            <div class="lb-caption-panel"><p></p></div>
        </div>`
    );
}

function articleTop(chunk) {
    const output = { title:'', subtitle:'', date:'', mirrors:'' }
    const rows = chunk.split("\n").forEach(
        x => {
            x = x.trim();
            if (x.startsWith("title:")) { x = x.substring('title:'.length).trim(); if (x.length) { output.title = `<h1 class="for-toc">${ autoFormat(x) }</h1>`; } document.title = x; }
            if (x.startsWith("subtitle:")) { x = x.substring('subtitle:'.length).trim(); if (x.length) { output.subtitle = `<h2>${ autoFormat(x) }</h2>`; } }
            if (x.startsWith("date:")) { x = x.substring('date:'.length).trim(); if (x.length) { output.date = `<div class="page-date">${ dateFromISO(x) }</div>`; } }
            if (x.startsWith("theme:")) { x = x.substring('theme:'.length).trim(); if (x.length) { document.querySelector('.page-header')?.classList.add(x); } }
            if (x.startsWith("mirrors:")) { x = x.substring('mirrors:'.length).trim(); if (x.length) { output.mirrors = `<div class="page-mirrors label-external">This page's contents were also posted in other places: ${ x.split(",").map(m => externalDomainParse(m,2)).join("") }</div>`; } }
            if (x == "toc") { loadToc = true; }
            if (x == "wide") { HTML.classList.add("wider"); }
            if (x.toLowerCase() == "unsetwidth") {
                document.querySelector('.menu .grid .grid').insertAdjacentHTML("beforeend", '<div><label for="unset-width">Unlimited page width:</label><input type="checkbox" class="slide-checkbox" id="unset-width"></div>');
                if (localStorage.getItem("unset-width-" + window.location.pathname) != 'false') {
                    document.getElementById("unset-width").checked = true;
                    HTML.classList.add("unset-width");
                }
                document.getElementById("unset-width")?.addEventListener("change", function() {
                    HTML.classList.toggle(this.id, this.checked);
                    localStorage.setItem("unset-width-" + window.location.pathname, this.checked)
                    tocUpdate();
                });
            }
        }
    );
    document.querySelector('.article')?.insertAdjacentHTML('afterbegin', `<div class="article__top">
        ${ output.title }
        ${ output.subtitle }
        ${ output.date }
        ${ output.mirrors }
    </div>`);
    return '';
}

window.addEventListener("load", init);


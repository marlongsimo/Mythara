class_name Svg
## Die Symbole des Live-Spiels (willkommen.html, anmelden.html, anschluss.ts KAMPFZEICHEN) als SVG-Text, scharf gerastert.
const S := {
	"person": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="4" fill="%c"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" fill="%c"/></svg>',
	"schloss": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 10h14v11H5z" fill="%c"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="%c" stroke-width="2"/></svg>',
	"auge": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="%c"/><circle cx="12" cy="12" r="3.2" fill="#0f0d0c"/></svg>',
	"post": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 5h20v14H2z" opacity=".25" fill="%c"/><path d="M2 5h20v14H2zm2 2v.5l8 5.5 8-5.5V7zm16 10V9.9l-8 5.5-8-5.5V17z" fill="%c"/></svg>',
	"zahnrad": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M19.4 13a7.8 7.8 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.8a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.5 11a7.8 7.8 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1L11 21h4l.4-2.8a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z"/></svg>',
	"abmelden": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M4 3h10v4h-2V5H6v14h6v-2h2v4H4z"/><path fill="%c" d="M15 8l5 4-5 4v-3H9v-2h6z"/></svg>',
	"neuigkeiten": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M3 10v4h3l6 4V6L6 10zm14.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM15 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
	"welt": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8 8 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h2.9c.4 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16zM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.4 6.7 8 8zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8 8 0 0 1 0 4z"/></svg>',
	"insspiel": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="2" stroke-linecap="round"><path d="M4 4l11 11M20 4 9 15M14 18l4 4M10 18l-4 4M13 16l3-3M11 16l-3-3"/></svg>',
	"haken": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
	"mehr": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="m11 19-6-6M8 16l-4 4M5 21l-2-2"/></svg>',
	"einzel": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6M16 16l4 4M19 21l2-2"/></svg>',
	"sicher": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5.5c0 4.4 3 7.8 7 9.5 4-1.7 7-5.1 7-9.5V6z"/><path d="M9 12l2 2 4-4"/></svg>',
}
static var _cache := {}
const S2 := {
	"herz": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>',
	"blitz": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%c" d="M13.5 2 5 14h6l-1 8 9-12h-6z"/></svg>',
}

## SVG als Textur, px = Kantenlänge in Bildpunkten (mit `oversample` für Skalierung), farbe ersetzt %c
static func tex(name: String, px: int, farbe: Color = Color("d9b25f"), oversample := 2.0) -> Texture2D:
	var key := "%s_%d_%s" % [name, px, farbe.to_html()]
	if _cache.has(key):
		return _cache[key]
	var text: String = String(S[name] if S.has(name) else S2[name]).replace("%c", "#" + farbe.to_html(false))
	var img := Image.new()
	img.load_svg_from_string(text, float(px) * oversample / 24.0)
	var t := ImageTexture.create_from_image(img)
	_cache[key] = t
	return t

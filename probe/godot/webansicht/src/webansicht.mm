// WebAnsicht – durchsichtige WKWebView über der Godot-Ansicht (iOS), als GDExtension (godot-cpp, MIT).
// Machbarkeitstest „Godot-WebView“ (Zweig claude/godot-webview). Siehe ../LIESMICH.md.
//
// - Die Seite kommt aus einer ZIP-Datei im Spielpaket (res://…/web.zip) über das eigene Schema riftmere://app/… –
//   nichts wird aus dem Netz geladen, fetch() auf eigene Dateien funktioniert (anders als bei file://).
// - Touch: hitTest gibt nur dann die WebView zurück, wenn der Punkt in einer der Trefferflächen liegt, die die Seite meldet
//   (window.webkit.messageHandlers.godot.postMessage({flaechen:[x,y,b,h,…]}), CSS-Pixel = UIKit-Punkte). Sonst nil →
//   UIKit gibt die Berührung an die Godot-Ansicht darunter (Mehrfinger, Ziehen, langes Drücken bleiben Godot-Gesten).
// - Brücke: Seite → Godot per postMessage (Signal „nachricht“), Godot → Seite per js() (evaluateJavaScript).
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#include <mach/mach.h>

#include <godot_cpp/classes/node.hpp>
#include <godot_cpp/classes/zip_reader.hpp>
#include <godot_cpp/classes/time.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/godot.hpp>
#include <godot_cpp/variant/utility_functions.hpp>

// Die App linkt WebKit sonst nicht (Godots Xcode-Projekt kennt die Bibliothek nicht): Linker-Hinweis im Objekt selbst.
__asm__(".linker_option \"-framework\", \"WebKit\"");

using namespace godot;

class WebAnsicht;

// Woher fehlende große Dateien (Rüstungsteile, Modelle) nachgeladen werden: dieselbe Quelle wie im Web (Cloudflare R2). Per daten_basis_setzen änderbar.
static NSString *g_datenBasis = @"https://daten.mythara-dungeon.de/";   // R2
static NSString *g_webBasis = @"https://riftmere.de/";                  // die Website (2D-Figuren, Heldeneditor-Ebenen)

static NSString *ns(const String &s) { return [NSString stringWithUTF8String:s.utf8().get_data()]; }
static String gs(NSString *s) { return s ? String::utf8(s.UTF8String) : String(); }

// ───────────── WebView mit Durchlass ─────────────
@interface RMWebView : WKWebView
@property(nonatomic, assign) BOOL durchlass;           // NO: die WebView nimmt jede Berührung (z. B. Anmeldung)
@property(nonatomic, strong) NSArray<NSValue *> *flaechen;
@property(nonatomic, assign) NSInteger treffer_web, treffer_welt;
@end
@implementation RMWebView
- (UIView *)hitTest:(CGPoint)p withEvent:(UIEvent *)e {
	if (self.hidden || self.alpha < 0.01) return nil;
	if (!self.durchlass || self.flaechen == nil) return [super hitTest:p withEvent:e]; // keine Meldung seit dem Laden: ganze Seite (Anmeldung, Willkommen …)
	for (NSValue *v in self.flaechen) {
		if (CGRectContainsPoint(v.CGRectValue, p)) {
			if (e.type == UIEventTypeTouches) self.treffer_web++;
			return [super hitTest:p withEvent:e];
		}
	}
	if (e.type == UIEventTypeTouches) self.treffer_welt++;
	return nil; // → Godot-Ansicht darunter
}
@end

// ───────────── Bote: Nachrichten, Schema, Navigation ─────────────
@interface RMBote : NSObject <WKScriptMessageHandler, WKURLSchemeHandler, WKNavigationDelegate, WKUIDelegate>
- (void)zeigen:(NSString *)text;
@property(nonatomic, strong) NSMutableSet *gestoppt; // abgebrochene Schema-Aufgaben (nachgeladene Dateien dürfen dann nicht mehr antworten)
@property(nonatomic, assign) NSInteger offen;     // laufende Nachladungen
@property(nonatomic, assign) WebAnsicht *ziel;
@property(nonatomic, weak) RMWebView *ansicht;
@end

class WebAnsicht : public Node {
	GDCLASS(WebAnsicht, Node)

	RMWebView *ansicht = nil;
	RMBote *bote = nil;
	Ref<ZIPReader> zip;
	Dictionary dateien; // Pfad → true
	int64_t flaechen_us = 0;

protected:
	static void _bind_methods() {
		ClassDB::bind_method(D_METHOD("oeffnen", "zip_pfad", "startseite"), &WebAnsicht::oeffnen);
		ClassDB::bind_method(D_METHOD("schliessen"), &WebAnsicht::schliessen);
		ClassDB::bind_method(D_METHOD("js", "code"), &WebAnsicht::js);
		ClassDB::bind_method(D_METHOD("sichtbar_setzen", "an"), &WebAnsicht::sichtbar_setzen);
		ClassDB::bind_method(D_METHOD("durchlass_setzen", "an"), &WebAnsicht::durchlass_setzen);
		ClassDB::bind_method(D_METHOD("flaechen_setzen", "r"), &WebAnsicht::flaechen_setzen);
		ClassDB::bind_method(D_METHOD("flaechen_anzahl"), &WebAnsicht::flaechen_anzahl);
		ClassDB::bind_method(D_METHOD("groesse_punkte"), &WebAnsicht::groesse_punkte);
		ClassDB::bind_method(D_METHOD("app_speicher_mb"), &WebAnsicht::app_speicher_mb);
		ClassDB::bind_method(D_METHOD("treffer"), &WebAnsicht::treffer);
		ClassDB::bind_method(D_METHOD("daten_basis_setzen", "url"), &WebAnsicht::daten_basis_setzen);
		ClassDB::bind_method(D_METHOD("web_basis_setzen", "url"), &WebAnsicht::web_basis_setzen);
		ADD_SIGNAL(MethodInfo("nachricht", PropertyInfo(Variant::STRING, "text")));
		ADD_SIGNAL(MethodInfo("geladen"));
		ADD_SIGNAL(MethodInfo("fehler", PropertyInfo(Variant::STRING, "text")));
	}

public:
	~WebAnsicht() { schliessen(); }

	bool oeffnen(const String &zip_pfad, const String &startseite) {
		schliessen();
		zip.instantiate();
		if (zip->open(zip_pfad) != OK) {
			UtilityFunctions::push_error("WebAnsicht: ZIP fehlt: ", zip_pfad);
			return false;
		}
		dateien.clear();
		PackedStringArray l = zip->get_files();
		for (int i = 0; i < l.size(); i++) dateien[l[i]] = true;

		UIWindow *fenster = nil;
		for (UIScene *s in UIApplication.sharedApplication.connectedScenes) {
			if (![s isKindOfClass:UIWindowScene.class]) continue;
			for (UIWindow *w in ((UIWindowScene *)s).windows) {
				if (w.isKeyWindow || !fenster) fenster = w;
			}
		}
		UIView *wurzel = fenster.rootViewController.view;
		if (!wurzel) {
			UtilityFunctions::push_error("WebAnsicht: keine Godot-Ansicht gefunden");
			return false;
		}
		bote = [RMBote new];
		bote.ziel = this;
		WKWebViewConfiguration *k = [WKWebViewConfiguration new];
		[k setURLSchemeHandler:bote forURLScheme:@"riftmere"];
		[k.userContentController addScriptMessageHandler:bote name:@"godot"];
		k.applicationNameForUserAgent = @"RiftmereApp RiftmereGodot";
		k.allowsInlineMediaPlayback = YES;
		k.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
		k.suppressesIncrementalRendering = NO;

		RMWebView *w = [[RMWebView alloc] initWithFrame:wurzel.bounds configuration:k];
		w.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
		w.opaque = NO;
		w.backgroundColor = UIColor.clearColor;
		w.scrollView.backgroundColor = UIColor.clearColor;
		w.scrollView.scrollEnabled = NO;
		w.scrollView.bounces = NO;
		w.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
		w.allowsLinkPreview = NO;
		w.navigationDelegate = bote;
		w.UIDelegate = bote; // alert/confirm/prompt und window.open (ohne Delegate liefert confirm() stumm false)
		if (@available(iOS 15.0, *)) w.underPageBackgroundColor = UIColor.clearColor;
		if (@available(iOS 16.4, *)) w.inspectable = YES; // Safari → Entwickler (nur Test)
		w.durchlass = YES;
		w.flaechen = nil;
		bote.ansicht = w;
		[wurzel addSubview:w];
		ansicht = w;
		NSString *url = [@"riftmere://app/" stringByAppendingString:ns(startseite)];
		[w loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:url]]];
		return true;
	}

	void schliessen() {
		if (ansicht) {
			[ansicht.configuration.userContentController removeScriptMessageHandlerForName:@"godot"];
			[ansicht stopLoading];
			[ansicht removeFromSuperview];
			ansicht = nil;
		}
		if (bote) {
			bote.ziel = nullptr;
			bote = nil;
		}
		if (zip.is_valid()) {
			zip->close();
			zip.unref();
		}
	}

	void js(const String &code) {
		if (!ansicht) return;
		[ansicht evaluateJavaScript:ns(code) completionHandler:nil];
	}
	void sichtbar_setzen(bool an) { if (ansicht) ansicht.hidden = !an; }
	void durchlass_setzen(bool an) { if (ansicht) ansicht.durchlass = an; }
	void flaechen_setzen(const PackedFloat32Array &r) {
		if (!ansicht) return;
		NSMutableArray *a = [NSMutableArray arrayWithCapacity:r.size() / 4];
		for (int i = 0; i + 3 < r.size(); i += 4) [a addObject:[NSValue valueWithCGRect:CGRectMake(r[i], r[i + 1], r[i + 2], r[i + 3])]];
		ansicht.flaechen = a;
	}
	void flaechen_nativ(NSArray *r) {
		NSMutableArray *a = [NSMutableArray arrayWithCapacity:r.count / 4];
		for (NSUInteger i = 0; i + 3 < r.count; i += 4)
			[a addObject:[NSValue valueWithCGRect:CGRectMake([r[i] doubleValue], [r[i + 1] doubleValue], [r[i + 2] doubleValue], [r[i + 3] doubleValue])]];
		ansicht.flaechen = a;
	}
	void daten_basis_setzen(const String &url) { NSString *u = ns(url); if (u.length) g_datenBasis = [u hasSuffix:@"/"] ? u : [u stringByAppendingString:@"/"]; }
	void web_basis_setzen(const String &url) { NSString *u = ns(url); if (u.length) g_webBasis = [u hasSuffix:@"/"] ? u : [u stringByAppendingString:@"/"]; }
	int flaechen_anzahl() const { return ansicht ? (int)ansicht.flaechen.count : 0; }
	Vector2 groesse_punkte() const { return ansicht ? Vector2(ansicht.bounds.size.width, ansicht.bounds.size.height) : Vector2(); }
	Dictionary treffer() const {
		Dictionary d;
		d["web"] = ansicht ? (int64_t)ansicht.treffer_web : 0;
		d["welt"] = ansicht ? (int64_t)ansicht.treffer_welt : 0;
		return d;
	}
	// Speicher des App-Prozesses (phys_footprint, wie Xcode ihn zeigt). Der WebContent-Prozess von WebKit läuft getrennt und ist NICHT enthalten.
	double app_speicher_mb() const {
		task_vm_info_data_t info;
		mach_msg_type_number_t n = TASK_VM_INFO_COUNT;
		if (task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&info, &n) != KERN_SUCCESS) return -1.0;
		return (double)info.phys_footprint / (1024.0 * 1024.0);
	}

	PackedByteArray datei_lesen(const String &pfad) {
		if (zip.is_null() || !dateien.has(pfad)) return PackedByteArray();
		return zip->read_file(pfad, true);
	}
	void melden(const String &text) { emit_signal("nachricht", text); }
	void geladen_melden() { emit_signal("geladen"); }
	void fehler_melden(const String &text) { emit_signal("fehler", text); }
};

static NSString *mime(NSString *pfad) {
	NSString *e = pfad.pathExtension.lowercaseString;
	NSDictionary *m = @{ @"html" : @"text/html; charset=utf-8", @"js" : @"text/javascript; charset=utf-8", @"css" : @"text/css; charset=utf-8",
		@"json" : @"application/json", @"webp" : @"image/webp", @"png" : @"image/png", @"jpg" : @"image/jpeg", @"jpeg" : @"image/jpeg",
		@"svg" : @"image/svg+xml", @"woff2" : @"font/woff2", @"woff" : @"font/woff", @"glb" : @"model/gltf-binary", @"mp3" : @"audio/mpeg",
		@"ogg" : @"audio/ogg", @"wasm" : @"application/wasm", @"txt" : @"text/plain; charset=utf-8" };
	return m[e] ?: @"application/octet-stream";
}

@implementation RMBote
- (void)userContentController:(WKUserContentController *)u didReceiveScriptMessage:(WKScriptMessage *)m {
	if (!self.ziel) return;
	id b = m.body;
	// schneller Weg: Trefferflächen setzt die WebView selbst, ohne Umweg über Godot
	if ([b isKindOfClass:NSDictionary.class] && [b[@"flaechen"] isKindOfClass:NSArray.class]) {
		self.ziel->flaechen_nativ(b[@"flaechen"]);
		if (!b[@"melden"]) return;
	}
	NSString *text = nil;
	if ([b isKindOfClass:NSString.class]) text = b;
	else if ([NSJSONSerialization isValidJSONObject:b]) text = [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:b options:0 error:nil] encoding:NSUTF8StringEncoding];
	if (text) self.ziel->melden(gs(text));
}
- (void)zeigen:(NSString *)text {
	// Fehler sichtbar machen: an Godot (Signal „fehler“) und als rotes Feld in der Seite (bruecke_app.ts: window.__rmFehler)
	if (self.ziel) self.ziel->fehler_melden(gs(text));
	NSData *j = [NSJSONSerialization dataWithJSONObject:@[ text ?: @"" ] options:0 error:nil];
	NSString *arr = j ? [[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding] : @"[\"?\"]";
	NSString *str = arr.length > 2 ? [arr substringWithRange:NSMakeRange(1, arr.length - 2)] : @"\"?\"";
	[self.ansicht evaluateJavaScript:[NSString stringWithFormat:@"window.__rmFehler&&window.__rmFehler(%@)", str] completionHandler:nil];
}
- (void)webView:(WKWebView *)w startURLSchemeTask:(id<WKURLSchemeTask>)t {
	NSURL *url = t.request.URL;
	NSString *pfad = url.path ?: @"";
	if ([pfad hasPrefix:@"/"]) pfad = [pfad substringFromIndex:1];
	// Verzeichnis → index.html (der Browser macht es von selbst; „Ins Spiel“ navigiert auf „…/echtzeit/“)
	if (pfad.length == 0 || [pfad hasSuffix:@"/"]) pfad = [pfad stringByAppendingString:@"index.html"];
	PackedByteArray d = self.ziel ? self.ziel->datei_lesen(gs(pfad)) : PackedByteArray();
	if (!d.size() && self.ziel && pfad.pathExtension.length == 0) {
		NSString *p2 = [pfad stringByAppendingString:@"/index.html"];
		d = self.ziel->datei_lesen(gs(p2));
		if (d.size()) pfad = p2;
	}
	if (!d.size()) {
		if ([self nachladen:t pfad:pfad url:url]) return; // große Dateien (Rüstungsteile, Modelle): von R2 holen, im Cache behalten – antwortet selbst
		NSString *e = pfad.pathExtension.lowercaseString;
		if ([@[ @"html", @"js", @"json", @"css", @"woff2" ] containsObject:e]) [self zeigen:[@"404 " stringByAppendingString:pfad]]; // Bilder nicht: zu viele
	}
	[self antworten:t url:url pfad:pfad daten:(d.size() ? [NSData dataWithBytes:d.ptr() length:d.size()] : [NSData data]) status:(d.size() ? 200 : 404)];
}
- (void)antworten:(id<WKURLSchemeTask>)t url:(NSURL *)url pfad:(NSString *)pfad daten:(NSData *)daten status:(NSInteger)status {
	NSHTTPURLResponse *r = [[NSHTTPURLResponse alloc] initWithURL:url statusCode:status HTTPVersion:@"HTTP/1.1"
												headerFields:@{ @"Content-Type" : mime(pfad), @"Content-Length" : [NSString stringWithFormat:@"%lu", (unsigned long)daten.length],
													@"Access-Control-Allow-Origin" : @"*", @"Cache-Control" : @"no-cache" }];
	[t didReceiveResponse:r];
	[t didReceiveData:daten];
	[t didFinish];
}
- (void)ladeHinweis {
	[self.ansicht evaluateJavaScript:[NSString stringWithFormat:@"window.__rmLaden&&window.__rmLaden(%ld)", (long)self.offen] completionHandler:nil];
}
// Woher eine Datei kommt, die nicht im Paket liegt (Liste wie webansicht/nachgeladen.mjs): R2 oder die Website; nil = nirgends (→ 404).
- (NSString *)quelleFuer:(NSString *)pfad {
	NSString *e = pfad.pathExtension.lowercaseString;
	if (![@[ @"glb", @"json", @"webp", @"png", @"jpg", @"mp3" ] containsObject:e]) return nil;
	for (NSString *p in @[ @"echtzeit/welt/", @"echtzeit/welt3d/", @"echtzeit/musik/", @"img/figuren-echt3d/", @"img/objekte3d/" ])
		if ([pfad hasPrefix:p]) return g_datenBasis;
	for (NSString *p in @[ @"img/figuren-fabrik/", @"img/figuren/" ])
		if ([pfad hasPrefix:p]) return g_webBasis;
	return nil;
}
// Nachladen großer Dateien (Entscheidung des Nutzers 12.12.): Rüstungsteile, Weltdaten, Heldeneditor-Ebenen u. a. liegen nicht im Paket,
// sondern kommen beim Bedarf und bleiben im Cache des Geräts (Caches/riftmere-daten). Weltdaten (echtzeit/…) werden nach 24 h neu geprüft,
// bei Fehler gilt der alte Stand.
- (BOOL)nachladen:(id<WKURLSchemeTask>)t pfad:(NSString *)pfad url:(NSURL *)url {
	NSString *basis = [self quelleFuer:pfad];
	if (!basis) return NO;
	NSString *wurzel = [(NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, YES).firstObject ?: NSTemporaryDirectory()) stringByAppendingPathComponent:@"riftmere-daten"];
	NSString *datei = [wurzel stringByAppendingPathComponent:pfad];
	NSData *vorhanden = [NSData dataWithContentsOfFile:datei];
	if (vorhanden.length) {
		NSDate *geaendert = [NSFileManager.defaultManager attributesOfItemAtPath:datei error:nil][NSFileModificationDate];
		BOOL frisch = ![pfad hasPrefix:@"echtzeit/"] || (geaendert && -[geaendert timeIntervalSinceNow] < 86400.0);
		if (frisch) { [self antworten:t url:url pfad:pfad daten:vorhanden status:200]; return YES; }
	}
	NSString *kodiert = [pfad stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.URLPathAllowedCharacterSet];
	NSURL *fern = kodiert ? [NSURL URLWithString:[basis stringByAppendingString:kodiert]] : nil;
	if (!fern) return NO;
	if (!self.gestoppt) self.gestoppt = [NSMutableSet set];
	self.offen++;
	[self ladeHinweis];
	NSValue *schluessel = [NSValue valueWithNonretainedObject:t];
	[[NSURLSession.sharedSession dataTaskWithURL:fern completionHandler:^(NSData *data, NSURLResponse *r, NSError *err) {
		dispatch_async(dispatch_get_main_queue(), ^{
			self.offen--;
			[self ladeHinweis];
			BOOL weg = [self.gestoppt containsObject:schluessel];
			[self.gestoppt removeObject:schluessel];
			NSInteger code = [r isKindOfClass:NSHTTPURLResponse.class] ? ((NSHTTPURLResponse *)r).statusCode : 0;
			BOOL gut = (err == nil) && data.length > 0 && code == 200;
			if (gut) {
				[NSFileManager.defaultManager createDirectoryAtPath:[datei stringByDeletingLastPathComponent] withIntermediateDirectories:YES attributes:nil error:nil];
				[data writeToFile:datei atomically:YES];
			} else if (!vorhanden.length && !(code == 404 && [pfad containsString:@".mobil."])) { // .mobil-Fassungen sind optional: der Client probiert sie und fällt selbst auf die volle Datei zurück (kein Fehler)
				[self zeigen:[NSString stringWithFormat:@"Nachladen %@: %@", pfad, err ? err.localizedDescription : [NSString stringWithFormat:@"HTTP %ld", (long)code]]];
			}
			if (weg) return;
			NSData *antwort = gut ? data : (vorhanden.length ? vorhanden : [NSData data]);
			[self antworten:t url:url pfad:pfad daten:antwort status:(antwort.length ? 200 : 404)];
		});
	}] resume];
	return YES;
}
- (void)webView:(WKWebView *)w stopURLSchemeTask:(id<WKURLSchemeTask>)t {
	if (!self.gestoppt) self.gestoppt = [NSMutableSet set];
	[self.gestoppt addObject:[NSValue valueWithNonretainedObject:t]];
}
- (void)webView:(WKWebView *)w didCommitNavigation:(WKNavigation *)n {
	self.ansicht.flaechen = nil; // neue Seite: bis sie Flächen meldet, nimmt die WebView jede Berührung
}
- (void)webView:(WKWebView *)w didFinishNavigation:(WKNavigation *)n {
	if (self.ziel) self.ziel->geladen_melden();
}
- (void)webView:(WKWebView *)w didFailProvisionalNavigation:(WKNavigation *)n withError:(NSError *)e {
	[self zeigen:[@"Navigation: " stringByAppendingString:e.localizedDescription ?: @"?"]];
}
- (void)webView:(WKWebView *)w didFailNavigation:(WKNavigation *)n withError:(NSError *)e {
	[self zeigen:[@"Navigation fehlgeschlagen: " stringByAppendingString:e.localizedDescription ?: @"?"]];
}
// Links mit target=_blank / window.open: in derselben Ansicht laden
- (WKWebView *)webView:(WKWebView *)w createWebViewWithConfiguration:(WKWebViewConfiguration *)c forNavigationAction:(WKNavigationAction *)a windowFeatures:(WKWindowFeatures *)f {
	if (a.request.URL) [w loadRequest:a.request];
	return nil;
}
- (UIViewController *)oberster:(WKWebView *)w {
	UIViewController *v = w.window.rootViewController;
	while (v.presentedViewController) v = v.presentedViewController;
	return v;
}
- (void)webView:(WKWebView *)w runJavaScriptAlertPanelWithMessage:(NSString *)m initiatedByFrame:(WKFrameInfo *)f completionHandler:(void (^)(void))ch {
	UIAlertController *a = [UIAlertController alertControllerWithTitle:nil message:m preferredStyle:UIAlertControllerStyleAlert];
	[a addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *x) { ch(); }]];
	UIViewController *v = [self oberster:w];
	if (v) [v presentViewController:a animated:YES completion:nil]; else ch();
}
- (void)webView:(WKWebView *)w runJavaScriptConfirmPanelWithMessage:(NSString *)m initiatedByFrame:(WKFrameInfo *)f completionHandler:(void (^)(BOOL))ch {
	UIAlertController *a = [UIAlertController alertControllerWithTitle:nil message:m preferredStyle:UIAlertControllerStyleAlert];
	[a addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *x) { ch(YES); }]];
	[a addAction:[UIAlertAction actionWithTitle:@"Abbrechen" style:UIAlertActionStyleCancel handler:^(UIAlertAction *x) { ch(NO); }]];
	UIViewController *v = [self oberster:w];
	if (v) [v presentViewController:a animated:YES completion:nil]; else ch(NO);
}
- (void)webView:(WKWebView *)w runJavaScriptTextInputPanelWithPrompt:(NSString *)p defaultText:(NSString *)d initiatedByFrame:(WKFrameInfo *)f completionHandler:(void (^)(NSString *))ch {
	UIAlertController *a = [UIAlertController alertControllerWithTitle:nil message:p preferredStyle:UIAlertControllerStyleAlert];
	[a addTextFieldWithConfigurationHandler:^(UITextField *t) { t.text = d; }];
	[a addAction:[UIAlertAction actionWithTitle:@"OK" style:UIAlertActionStyleDefault handler:^(UIAlertAction *x) { ch(a.textFields.firstObject.text); }]];
	[a addAction:[UIAlertAction actionWithTitle:@"Abbrechen" style:UIAlertActionStyleCancel handler:^(UIAlertAction *x) { ch(nil); }]];
	UIViewController *v = [self oberster:w];
	if (v) [v presentViewController:a animated:YES completion:nil]; else ch(nil);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)w {
	// iOS beendet den WebContent-Prozess bei Speichernot – dann neu laden (die Seite holt ihren Stand von Godot)
	if (self.ziel) self.ziel->fehler_melden("WebContent-Prozess beendet (Speicher?) – lade neu");
	[w reload];
}
@end

// ───────────── Anmeldung bei Godot ─────────────
static void webansicht_start(ModuleInitializationLevel l) {
	if (l != MODULE_INITIALIZATION_LEVEL_SCENE) return;
	GDREGISTER_CLASS(WebAnsicht);
}
static void webansicht_ende(ModuleInitializationLevel l) {
}
extern "C" {
GDExtensionBool GDE_EXPORT webansicht_init(GDExtensionInterfaceGetProcAddress p, const GDExtensionClassLibraryPtr b, GDExtensionInitialization *i) {
	GDExtensionBinding::InitObject o(p, b, i);
	o.register_initializer(webansicht_start);
	o.register_terminator(webansicht_ende);
	o.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
	return o.init();
}
}

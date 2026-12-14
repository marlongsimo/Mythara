extends "res://hud/willkommen.gd"
## Testszene: Willkommen mit ans Ende gescrollten Neuigkeiten (prüft, dass die Liste scrollt).
func _bauen() -> void:
	super._bauen()
	for n in _inhalt.get_children():
		if n is ScrollContainer:
			var sc: ScrollContainer = n
			await get_tree().process_frame
			await get_tree().process_frame
			var m := sc.get_v_scroll_bar().max_value - sc.get_v_scroll_bar().page
			print("scroll max ", m)
			sc.scroll_vertical = int(m)

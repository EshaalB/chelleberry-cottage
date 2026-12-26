// no black console window behind the game
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// The whole desktop app. The window is described in tauri.conf.json. The page is given no commands, so it can't touch the computer.
fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("Chelleberry Cottage could not open its window");
}

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, io::Write, path::PathBuf};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    platform::windows::{IconExtWindows, WindowBuilderExtWindows},
    window::{Fullscreen, Icon, WindowBuilder},
};
use wry::{
    NewWindowResponse, PageLoadEvent, WebContext, WebViewBuilder, WebViewBuilderExtWindows,
    WebViewExtWindows,
};

mod service;
#[cfg(feature = "github-updates")]
mod updates;
use service::*;

enum Action {
    Full,
    Open,
    Home,
    Close,
    Graphics,
    CatalogueIdle(bool),
    Loaded,
    Recovery,
}

fn allowed(raw: &str) -> bool {
    url::Url::parse(raw).is_ok_and(|u| {
        u.scheme() == "https"
            && u.username().is_empty()
            && u.password().is_none()
            && u.port().is_none()
            && u.host_str().is_some_and(|h| HOSTS.contains(&h))
    })
}

fn save(path: &std::path::Path, value: &str) -> std::io::Result<()> {
    let mut temp = tempfile::NamedTempFile::new_in(path.parent().unwrap())?;
    temp.write_all(value.as_bytes())?;
    temp.persist(path)?;
    Ok(())
}

fn main() -> wry::Result<()> {
    let events = EventLoopBuilder::<Action>::with_user_event().build();
    let data =
        PathBuf::from(std::env::var_os("LOCALAPPDATA").expect("Windows app data")).join(PROFILE);
    fs::create_dir_all(&data).expect("Create app data directory");
    let graphics = data.join("graphics");
    let full = data.join("fullscreen");
    let start_gpu = fs::read_to_string(&graphics).as_deref().ok() != Some("off");
    let fullscreen = fs::read_to_string(&full).as_deref().ok() != Some("off");
    let window = WindowBuilder::new()
        .with_title(TITLE)
        .with_window_icon(Icon::from_resource(101, Some((32, 32).into())).ok())
        .with_taskbar_icon(Icon::from_resource(101, Some((64, 64).into())).ok())
        .with_inner_size(LogicalSize::new(1280, 720))
        .with_min_inner_size(LogicalSize::new(760, 460))
        .with_fullscreen(fullscreen.then_some(Fullscreen::Borderless(None)))
        .build(&events)
        .expect("Create window");
    let mut profile = WebContext::new(Some(data.join("WebView")));
    let mut builder = WebViewBuilder::new_with_web_context(&mut profile);
    if !start_gpu {
        builder = builder.with_additional_browser_args("--disable-gpu");
    }
    let ipc = events.create_proxy();
    let loaded = events.create_proxy();
    let recovery = events.create_proxy();
    let script = format!(
        "(()=>{{if (window.top !== window || location.origin !== 'https://www.twitch.tv') return;const home={:?}, gpu={start_gpu}, css={:?};\n{}\n{}\n{}\n}})();",
        HOME,
        include_str!("tv.css"),
        include_str!("catalog.js"),
        include_str!("player.js"),
        include_str!("tv.js")
    );
    let web = builder
        .with_background_color((14, 14, 16, 255))
        .with_browser_accelerator_keys(false)
        .with_initialization_script_for_main_only(script, false)
        .with_navigation_handler(|raw| allowed(&raw) || raw == "about:blank")
        .with_new_window_req_handler(|raw, _| {
            if allowed(&raw) {
                let _ = open::that_detached(raw);
            }
            NewWindowResponse::Deny
        })
        .with_on_page_load_handler(move |event, _| {
            if matches!(event, PageLoadEvent::Finished) {
                let _ = loaded.send_event(Action::Loaded);
            }
        })
        .with_ipc_handler(move |req| {
            if !allowed(&req.uri().to_string()) {
                return;
            }
            let action = match req.body().as_str() {
                "fullscreen" => Action::Full,
                "home" => Action::Home,
                "open" => Action::Open,
                "close" => Action::Close,
                "graphics" => Action::Graphics,
                "memory:idle" => Action::CatalogueIdle(true),
                "memory:active" => Action::CatalogueIdle(false),
                _ => return,
            };
            let _ = ipc.send_event(action);
        })
        .with_url(HOME)
        .build(&window)?;
    #[cfg(feature = "github-updates")]
    updates::start(data.clone());
    let mut catalogue_idle = false;
    let mut low_memory = false;
    events.run(move |event,_,flow| {
        *flow=ControlFlow::Wait;
        if let Event::UserEvent(Action::CatalogueIdle(idle)) = &event {
            catalogue_idle = *idle;
        }
        if matches!(&event, Event::UserEvent(Action::CatalogueIdle(_)) |
            Event::WindowEvent { event: WindowEvent::Resized(_) | WindowEvent::Focused(_), .. }) {
            let low = window.is_minimized() || catalogue_idle;
            if low != low_memory {
                let level = if low { wry::MemoryUsageLevel::Low } else { wry::MemoryUsageLevel::Normal };
                if web.set_memory_usage_level(level).is_ok() { low_memory = low; }
            }
        }
        match event {
            Event::WindowEvent{event:WindowEvent::CloseRequested,..}|Event::UserEvent(Action::Close)=>*flow=ControlFlow::Exit,
            Event::WindowEvent{event:WindowEvent::Resized(size),..}=>{
                if size.width>0&&size.height>0 {let _=web.set_bounds(wry::Rect{size:size.into(),..Default::default()});}
            }
            Event::UserEvent(Action::Full)=>{
                let on=window.fullscreen().is_none();
                window.set_fullscreen(on.then(||Fullscreen::Borderless(window.current_monitor())));
                let _=save(&full,if on{"on"}else{"off"});
                let _=web.focus();
            }
            Event::UserEvent(Action::Home)=>{let _=web.load_url(HOME);}
            Event::UserEvent(Action::Open)=>{
                let dest=web.url().ok().and_then(|raw|{
                    let mut u=url::Url::parse(&raw).ok()?;
                    if !allowed(&raw)||u.host_str()!=url::Url::parse(HOME).ok()?.host_str()
                        || u.path().starts_with("/oauth"){return None;}
                    u.set_query(None);u.set_fragment(None);Some(u.to_string())
                }).unwrap_or_else(||HOME.to_owned());
                let _=open::that_detached(format!("microsoft-edge:{dest}")).or_else(|_|open::that_detached(dest));
            }
            Event::UserEvent(Action::Graphics)=>{
                let on=fs::read_to_string(&graphics).as_deref().ok()==Some("off");
                let ok=save(&graphics,if on{"on"}else{"off"}).is_ok();
                let _=web.evaluate_script(&format!("window.dispatchEvent(new CustomEvent('lounge-gpu',{{detail:{{ok:{ok},on:{on}}}}}))"));
            }
            Event::UserEvent(Action::Loaded)=>{
                let proxy=recovery.clone();
                let _=web.evaluate_script_with_callback("document.documentURI.startsWith('chrome-error:')",move|r|{
                    if r=="true"{let _=proxy.send_event(Action::Recovery);}
                });
            }
            Event::UserEvent(Action::Recovery)=>{
                let _=web.evaluate_script(&format!("document.body.innerHTML='<main style=\"font:24px system-ui;color:white;background:#10131c;height:100vh;display:grid;place-content:center\">Check your connection<br><a style=\"color:white\" href=\"{HOME}\">Try again</a></main>';document.querySelector('a').focus()"));
            }
            _=>{}
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn navigation_is_limited_to_service_hosts() {
        assert!(allowed(HOME));
        for bad in [
            "https://example.com",
            "file:///foo",
            "javascript:alert(1)",
            "about:blank",
        ] {
            assert!(!allowed(bad));
        }
        for bad in [
            HOME.replace("https:", "http:"),
            HOME.replace("www.", "www.evil."),
            HOME.replace("www.", "x@www."),
        ] {
            assert!(!allowed(&bad));
        }
    }
}

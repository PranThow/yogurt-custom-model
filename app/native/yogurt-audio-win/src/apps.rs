// Which processes are an app's own copies, for recording one app's sound (win::app_roots): kept apart from the Windows
// calls so it is tested on any computer.

/// (pid, parent pid, file name lowercased) of every process; wanted: file names lowercased.
/// The processes of a wanted name whose parent isn't of that name: one per running copy of the app.
pub fn roots(all: &[(u32, u32, String)], wanted: &[String]) -> Vec<(u32, String)> {
    all.iter()
        .filter(|(_, _, name)| wanted.contains(name))
        .filter(|(_, parent, name)| !all.iter().any(|(pid, _, n)| pid == parent && n == name))
        .map(|(pid, _, name)| (*pid, name.clone()))
        .collect()
}

/// The app command's names: "all" (or nothing) is every app; else names split on commas, file names lowercased
pub fn parse(list: &str) -> Vec<String> {
    let l = list.trim();
    if l.is_empty() || l.eq_ignore_ascii_case("all") {
        return Vec::new();
    }
    l.split(',').map(|a| a.trim().to_lowercase()).filter(|a| !a.is_empty()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_browser_is_its_main_process_and_not_its_tabs() {
        let all = vec![
            (10, 1, "explorer.exe".to_string()),
            (20, 10, "chrome.exe".to_string()),
            (21, 20, "chrome.exe".to_string()),
            (22, 20, "chrome.exe".to_string()),
            (30, 10, "spotify.exe".to_string()),
            (40, 10, "msedge.exe".to_string()),
        ];
        assert_eq!(roots(&all, &["chrome.exe".to_string()]), vec![(20, "chrome.exe".to_string())]);
        assert_eq!(roots(&all, &["chrome.exe".to_string(), "msedge.exe".to_string()]).len(), 2);
        assert!(roots(&all, &["zoom.exe".to_string()]).is_empty());
    }

    #[test]
    fn two_copies_are_two_roots() {
        let all = vec![(20, 1, "zoom.exe".to_string()), (21, 20, "zoom.exe".to_string()), (50, 2, "zoom.exe".to_string())];
        assert_eq!(roots(&all, &["zoom.exe".to_string()]).iter().map(|r| r.0).collect::<Vec<_>>(), vec![20, 50]);
    }

    #[test]
    fn names_from_the_command() {
        assert!(parse("all").is_empty());
        assert!(parse(" ").is_empty());
        assert_eq!(parse("Chrome.exe, msedge.exe"), vec!["chrome.exe", "msedge.exe"]);
    }
}

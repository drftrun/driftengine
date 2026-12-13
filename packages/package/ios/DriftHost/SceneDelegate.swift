import UIKit

/// The one scene: a window with the game in it, and the two moments a game is told about.
///
/// `project.yml` names this class in `UIApplicationSceneManifest` and asks for one scene, so an iPad
/// offers no second window of a game that has one state.
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    private var game: ViewController? { window?.rootViewController as? ViewController }

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = ViewController()
        window.makeKeyAndVisible()
        self.window = window
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        game?.pushFocus(true)
    }

    /// Told on the way out rather than the way back, so a game can pause its simulation and mute its
    /// mixer while the person is somewhere else. A call, the app switcher and the control centre all
    /// arrive here, and the page cannot see the last two for itself.
    func sceneWillResignActive(_ scene: UIScene) {
        game?.pushFocus(false)
    }
}

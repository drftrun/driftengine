import UIKit

/// The application, which is one scene holding one window holding one view controller.
///
/// No storyboard: a game has one screen and a storyboard for it is a file nobody reads and a merge
/// conflict nobody wants. The launch screen is declared in the generated Info.plist as the manifest's
/// background colour, which is what the window and the web view are painted too, so nothing flashes
/// between the icon and the game's first frame.
///
/// **The window belongs to a scene, `SceneDelegate`, and has to**: an application built with the iOS 27
/// SDK that still makes its window here does not launch at all.
@main
final class AppDelegate: UIResponder, UIApplicationDelegate {}

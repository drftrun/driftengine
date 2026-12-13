// A stand-in for UIKit: the part of it the iOS host uses, declared and doing nothing, so that
// `scripts/ios-check.mjs` can type-check the host away from a Mac. Each declaration is copied from Apple's
// documentation of it. What this cannot say is whether Apple's own has changed.
@_exported import Foundation
@_exported import FoundationNetworking

public typealias CGFloat = Foundation.CGFloat
public struct UIRectEdge: OptionSet {
  public let rawValue: UInt
  public init(rawValue: UInt) { self.rawValue = rawValue }
  public static let all = UIRectEdge(rawValue: 15)
}
open class UIResponder: NSObject {}
open class UIColor: NSObject {
  public static var black: UIColor { UIColor() }
  public override init() {}
  public init(red: CGFloat, green: CGFloat, blue: CGFloat, alpha: CGFloat) {}
}
open class UIScreen: NSObject {
  public static var main: UIScreen { UIScreen() }
  public var bounds: CGRect { .zero }
  public var maximumFramesPerSecond: Int { 60 }
  public var scale: CGFloat { 3 }
}
open class UIView: UIResponder {
  public struct AutoresizingMask: OptionSet {
    public let rawValue: UInt
    public init(rawValue: UInt) { self.rawValue = rawValue }
    public static let flexibleWidth = AutoresizingMask(rawValue: 2)
    public static let flexibleHeight = AutoresizingMask(rawValue: 16)
  }
  open var bounds: CGRect = .zero
  open var backgroundColor: UIColor?
  open var autoresizingMask: AutoresizingMask = []
  open var isOpaque = true
  open var window: UIWindow? { nil }
  open func addSubview(_ view: UIView) {}
  public init(frame: CGRect) {}
}
open class UIScrollView: UIView {
  public enum ContentInsetAdjustmentBehavior: Int { case automatic, scrollableAxes, never, always }
  open var bounces = true
  open var isScrollEnabled = true
  open var contentInsetAdjustmentBehavior: ContentInsetAdjustmentBehavior = .automatic
}
open class UIScene: NSObject { public class ConnectionOptions: NSObject {} }
open class UIWindowScene: UIScene { public var screen: UIScreen { .main } }
open class UISceneSession: NSObject {}
open class UIWindow: UIView {
  public init(windowScene: UIWindowScene) { super.init(frame: .zero) }
  open var rootViewController: UIViewController?
  open func makeKeyAndVisible() {}
  public var windowScene: UIWindowScene? { nil }
}
public protocol UIViewControllerTransitionCoordinatorContext {}
public protocol UIViewControllerTransitionCoordinator {
  @discardableResult func animate(
    alongsideTransition: ((UIViewControllerTransitionCoordinatorContext) -> Void)?,
    completion: ((UIViewControllerTransitionCoordinatorContext) -> Void)?
  ) -> Bool
}
open class UIPopoverPresentationController: NSObject {
  open var sourceView: UIView?
  open var sourceRect: CGRect = .zero
}
open class UIViewController: UIResponder {
  open var view: UIView! = UIView(frame: .zero)
  open var prefersStatusBarHidden: Bool { false }
  open var prefersHomeIndicatorAutoHidden: Bool { false }
  open var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [] }
  open var presentedViewController: UIViewController? { nil }
  open var popoverPresentationController: UIPopoverPresentationController? { nil }
  open func viewDidLoad() {}
  open func present(_ c: UIViewController, animated: Bool, completion: (() -> Void)? = nil) {}
  open func viewWillTransition(
    to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator
  ) {}
  public override init() {}
}
open class UIActivity: NSObject {}
open class UIActivityViewController: UIViewController {
  public init(activityItems: [Any], applicationActivities: [UIActivity]?) {}
}
open class UITextField: UIView { open var text: String? }
open class UIAlertAction: NSObject {
  public enum Style: Int { case `default`, cancel, destructive }
  public convenience init(title: String?, style: Style, handler: ((UIAlertAction) -> Void)? = nil) {
    self.init()
  }
}
open class UIAlertController: UIViewController {
  public enum Style: Int { case actionSheet, alert }
  public convenience init(title: String?, message: String?, preferredStyle: Style) { self.init() }
  open func addAction(_ a: UIAlertAction) {}
  open var textFields: [UITextField]? { nil }
  open func addTextField(configurationHandler: ((UITextField) -> Void)? = nil) {}
}
public class UIApplication: UIResponder {
  public static var shared: UIApplication { UIApplication() }
  public var isIdleTimerDisabled = false
  public struct OpenExternalURLOptionsKey: Hashable {}
  public func open(
    _ url: URL, options: [OpenExternalURLOptionsKey: Any] = [:],
    completionHandler: ((Bool) -> Void)? = nil
  ) {}
}
public protocol UIApplicationDelegate: AnyObject { init() }
extension UIApplicationDelegate { public static func main() {} }
public protocol UIWindowSceneDelegate: AnyObject {
  var window: UIWindow? { get set }
  func scene(
    _ scene: UIScene, willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions)
  func sceneDidBecomeActive(_ scene: UIScene)
  func sceneWillResignActive(_ scene: UIScene)
}

import Foundation

/// React Native ViewManager that vends LiquidGlassView to JavaScript.
/// Registered via the Objective-C bridge file (LiquidGlassViewManager.m).
@objc(LiquidGlassViewManager)
final class LiquidGlassViewManager: RCTViewManager {

  override func view() -> UIView! {
    return LiquidGlassView()
  }

  /// Must run on the main queue — UIKit requirement.
  override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}

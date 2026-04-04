import UIKit

/// A UIView that renders Apple's native Liquid Glass material (iOS 26+).
/// On older OS versions it renders as fully transparent — the JS layer
/// falls back to BlurView before this view is ever instantiated.
@objc(LiquidGlassView)
final class LiquidGlassView: UIView {

  // MARK: - Props (set by the React Native bridge)

  @objc var cornerRadius: CGFloat = 0 {
    didSet { applyCornerRadius() }
  }

  // MARK: - Private

  private weak var effectView: UIVisualEffectView?

  // MARK: - Init

  override init(frame: CGRect) {
    super.init(frame: frame)
    commonInit()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    commonInit()
  }

  private func commonInit() {
    backgroundColor = .clear
    clipsToBounds   = true

    if #available(iOS 26.0, *) {
      let effect = UIGlassEffect()
      let ev = UIVisualEffectView(effect: effect)
      ev.frame = bounds
      ev.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      ev.clipsToBounds = true
      // Insert behind everything so React Native children render on top
      insertSubview(ev, at: 0)
      effectView = ev
    }
  }

  // MARK: - Layout

  override func layoutSubviews() {
    super.layoutSubviews()
    effectView?.frame = bounds
    applyCornerRadius()
  }

  // MARK: - Helpers

  private func applyCornerRadius() {
    layer.cornerRadius          = cornerRadius
    effectView?.layer.cornerRadius = cornerRadius
    effectView?.clipsToBounds   = true
  }

  // MARK: - Subview management
  // Keep the glass effect behind any React Native-managed children.

  override func didAddSubview(_ subview: UIView) {
    super.didAddSubview(subview)
    if let ev = effectView, subview !== ev {
      sendSubviewToBack(ev)
    }
  }
}

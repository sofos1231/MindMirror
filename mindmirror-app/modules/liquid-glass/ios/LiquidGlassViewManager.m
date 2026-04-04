//
//  LiquidGlassViewManager.m
//  Objective-C bridge — required for React Native to discover the Swift module.
//

#import <React/RCTViewManager.h>

// Exposes the Swift LiquidGlassViewManager class to the React Native bridge.
RCT_EXTERN_MODULE(LiquidGlassViewManager, RCTViewManager)

// Exports the cornerRadius prop so JS can set it on the native view.
RCT_EXTERN_VIEW_PROPERTY(cornerRadius, CGFloat)

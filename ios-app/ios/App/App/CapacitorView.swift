import SwiftUI
import WebKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        NormaflowViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// WKWebView auf iOS kennt kein window.print(). Normaflow nutzt es für den A4-Bericht («PDF (A4) speichern»).
/// Hier wird window.print() umgeleitet: Die App erzeugt aus der Druckansicht ein A4-PDF und öffnet das
/// iOS-Teilen-Menü (Sichern in Dateien, Mail, AirDrop, Drucken).
final class NormaflowViewController: CAPBridgeViewController, WKScriptMessageHandler {

    private static let printShim = """
    (function(){
      var pending=[], rm=DOMTokenList.prototype.remove;
      window.__nfPrinting=false;
      // Während das PDF entsteht, darf die Seite die Druckansicht (body-Klasse) noch nicht zurücksetzen.
      DOMTokenList.prototype.remove=function(){
        if(window.__nfPrinting && document.body && this===document.body.classList){
          var self=this, a=arguments; pending.push(function(){rm.apply(self,a);}); return;
        }
        return rm.apply(this,arguments);
      };
      window.__nfPrintDone=function(){
        window.__nfPrinting=false; var p=pending; pending=[];
        p.forEach(function(f){f();});
        try{window.dispatchEvent(new Event('afterprint'));}catch(e){}
      };
      window.print=function(){
        if(window.__nfPrinting) return;
        window.__nfPrinting=true;
        window.webkit.messageHandlers.nfPrint.postMessage({title: document.title});
      };
    })();
    """

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let controller = webView?.configuration.userContentController else { return }
        controller.addUserScript(WKUserScript(source: Self.printShim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        controller.add(self, name: "nfPrint")
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "nfPrint" else { return }
        let title = ((message.body as? [String: Any])?["title"] as? String) ?? "Normaflow"
        DispatchQueue.main.async { [weak self] in self?.exportPDF(title: title) }
    }

    private func exportPDF(title: String) {
        guard let webView = webView else { return }

        // A4 hoch in Punkten, Ränder etwa 14 mm
        let paper = CGRect(x: 0, y: 0, width: 595.2, height: 841.8)
        let printable = paper.insetBy(dx: 40, dy: 40)

        let renderer = UIPrintPageRenderer()
        renderer.addPrintFormatter(webView.viewPrintFormatter(), startingAtPageAt: 0)
        renderer.setValue(NSValue(cgRect: paper), forKey: "paperRect")
        renderer.setValue(NSValue(cgRect: printable), forKey: "printableRect")

        let data = NSMutableData()
        UIGraphicsBeginPDFContextToData(data, paper, [kCGPDFContextTitle as String: title])
        let pages = renderer.numberOfPages
        renderer.prepare(forDrawingPages: NSRange(location: 0, length: pages))
        for page in 0..<pages {
            UIGraphicsBeginPDFPage()
            renderer.drawPage(at: page, in: UIGraphicsGetPDFContextBounds())
        }
        UIGraphicsEndPDFContext()

        webView.evaluateJavaScript("window.__nfPrintDone && window.__nfPrintDone()", completionHandler: nil)

        let safeName = title
            .components(separatedBy: CharacterSet(charactersIn: "/\\:?%*|\"<>"))
            .joined(separator: "_")
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent(safeName.isEmpty ? "Normaflow" : safeName)
            .appendingPathExtension("pdf")
        do {
            try data.write(to: url, options: .atomic)
        } catch {
            return
        }

        let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        if let popover = share.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
            popover.permittedArrowDirections = []
        }
        present(share, animated: true)
    }
}

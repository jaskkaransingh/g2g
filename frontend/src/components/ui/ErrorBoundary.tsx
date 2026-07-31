import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    }

    private handleReset = () => {
        this.setState({ hasError: false, error: null });
        window.location.reload();
    };

    private handleHome = () => {
        this.setState({ hasError: false, error: null });
        window.location.href = '/dashboard';
    };

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-canvas flex items-center justify-center p-6 text-fg">
                    <div className="max-w-md w-full bg-panel border border-line rounded-2xl p-8 shadow-2xl text-center space-y-6">
                        <div className="w-16 h-16 rounded-2xl bg-danger/15 text-danger flex items-center justify-center mx-auto border border-danger/30">
                            <AlertTriangle size={32} />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-xl font-bold">Something unexpected happened</h2>
                            <p className="text-xs text-muted leading-relaxed">
                                We prevented a display crash. Your progress and profile data are safe. Click below to reload cleanly.
                            </p>
                        </div>
                        <div className="flex gap-3 justify-center">
                            <button
                                onClick={this.handleHome}
                                className="btn btn-secondary text-xs px-4 py-2.5 flex items-center gap-2"
                            >
                                <Home size={15} /> Dashboard
                            </button>
                            <button
                                onClick={this.handleReset}
                                className="btn btn-primary text-xs px-5 py-2.5 flex items-center gap-2 font-bold"
                            >
                                <RefreshCw size={15} /> Refresh Screen
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

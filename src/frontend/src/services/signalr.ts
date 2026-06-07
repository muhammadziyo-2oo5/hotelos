import * as signalR from '@microsoft/signalr';

class SignalRService {
  private connection: signalR.HubConnection | null = null;
  private listeners: ((notification: any) => void)[] = [];

  public startConnection(): void {
    const token = localStorage.getItem('hotelos_token');
    if (!token) return;

    if (this.connection) {
      if (this.connection.state === signalR.HubConnectionState.Connected) {
        return;
      }
      this.connection.stop();
    }

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/notifications', {
        accessTokenFactory: () => localStorage.getItem('hotelos_token') || '',
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('ReceiveNotification', (notification) => {
      this.listeners.forEach((listener) => listener(notification));
    });

    this.connection
      .start()
      .then(() => {
        console.log('SignalR connected successfully.');
      })
      .catch((err) => {
        console.error('Error starting SignalR connection:', err);
      });
  }

  public stopConnection(): void {
    if (this.connection) {
      this.connection.stop().then(() => {
        this.connection = null;
        console.log('SignalR connection stopped.');
      });
    }
  }

  public addNotificationListener(callback: (notification: any) => void): void {
    this.listeners.push(callback);
  }

  public removeNotificationListener(callback: (notification: any) => void): void {
    this.listeners = this.listeners.filter((listener) => listener !== callback);
  }
}

export const signalRService = new SignalRService();

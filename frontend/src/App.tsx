import BookingWidget from './components/BookingWidget';

function App() {
  return (
    <div className="min-h-screen bg-kano-bg py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-between">
      <main className="flex-grow flex items-center justify-center">
        <BookingWidget />
      </main>
      <footer className="text-center text-xs text-kano-blue-light/60 mt-8 font-body">
        &copy; {new Date().getFullYear()} Kano Espacio de Bienestar. Todos los derechos reservados.
      </footer>
    </div>
  );
}

export default App;

import GridBackground from './components/GridBackground';
import DialNav from './components/DialNav';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Skills from './components/Skills';
import Intro from './components/Intro';
import Footer from './components/Footer';
import About from './components/About';
import Cursor from './components/Cursor';
import Scrollbar from './components/Scrollbar';

export default function App() {
  return (
    <>
      <GridBackground />
      <Intro />
      <DialNav />
      <main style={{ position: 'relative', zIndex: 1 }}>
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Experience />
      </main>
      <Footer />
      <Cursor />
      <Scrollbar />
    </>
  );
}

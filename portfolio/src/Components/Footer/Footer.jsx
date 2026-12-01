const Footer = () => {
  return (
    <div className='group relative overflow-hidden'>
      <footer className='glass-bar z-20 fixed bottom-0 w-full mx-auto h-14 sm:h-[75px] text-slate-100 text-lg border-t border-white/20 rounded-t-2xl shadow-[0_-18px_35px_rgba(15,23,42,0.22)] flex items-center'>
        <section className='max-w-4xl mx-auto px-4 sm:px-6 w-full flex flex-row items-center justify-between'>
          <address className='not-italic leading-tight'>
            <h2 className='uppercase tracking-widest text-xs text-white/60'>Email</h2>
            <a className='aurora-underline hover:text-[#8eceff] transition-colors' href='mailto:tomas.bance@gmail.com'> tomas.bance@gmail.com</a>
          </address>

          <nav className='flex flex-col sm:gap-1 leading-tight' aria-label='footer'>
            <h2 className='uppercase tracking-widest text-xs text-white/60'>Phone</h2>
            <a className='hover:text-[#ffd23f] transition-colors' href='tel:+4796889383'> (+47) 968 893 83</a>
          </nav>

          <div className='hidden flex-col md:flex sm:gap-1 text-right leading-tight text-white/70'>
            <p>
              Copyright &copy; <span id='year'>2023</span>
            </p>
            <p>All Rights Reserved</p>
          </div>
        </section>
      </footer>
      <div className='bar-shine fixed inset-x-0 bottom-0 z-[21] h-14 rounded-t-2xl sm:h-[75px]' aria-hidden='true' />
    </div>
  );
};

export default Footer;

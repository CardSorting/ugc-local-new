import React from 'react';
import Hero from '../components/Hero';
import UGCShowcase from '../components/UGCShowcase';
import LeadForm from '../components/LeadForm';
import { motion } from 'motion/react';

export default function HomePage() {
  return (
    <>
      <Hero />
      
      {/* Trusted By Section */}
      <section className="py-12 bg-zinc-950 border-y border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 mb-8">Trusted by local legends in your city</p>
          <div className="flex flex-wrap justify-center items-center gap-8 sm:gap-16 opacity-30 grayscale contrast-125">
            {['LOCAL BITES', 'IRON CORE', 'VELVET RETAIL', 'PET PALACE', 'URBAN BREW'].map((brand) => (
              <span key={brand} className="font-display text-2xl sm:text-3xl tracking-tighter text-white">{brand}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-24 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">📸</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">UGC Production</h3>
              <p className="text-zinc-500 leading-relaxed">
                High-quality, relatable content created by real people in your community. No models, no studios, just authenticity.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">📈</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">Ad Management</h3>
              <p className="text-zinc-500 leading-relaxed">
                We run your UGC as "Spark Ads" or "Whitelisted Content" to target local customers within a 5-mile radius of your store.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">🤝</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">Creator Sourcing</h3>
              <p className="text-zinc-500 leading-relaxed">
                We handle the vetting, contracting, and briefing of local creators so you can focus on running your business.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <UGCShowcase />
      
      {/* Social Proof Banner */}
      <section className="py-12 bg-emerald-600 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee">
          {[...Array(10)].map((_, i) => (
            <span key={i} className="font-display text-4xl sm:text-6xl text-white uppercase tracking-tighter mx-8">
              Authentic Growth • Local Impact • Real Results • UGC LOCAL • 
            </span>
          ))}
        </div>
      </section>

      <LeadForm />
    </>
  );
}

type ButtonProps = {
  children: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
};

export default function Button({
  children,
  type = 'button',
  disabled = false,
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="
        w-full
        rounded-2xl
        bg-gradient-to-r
        from-blue-600
        to-cyan-500
        py-3
        font-semibold
        text-white
        shadow-xl
        transition-all
        duration-300
        hover:scale-[1.02]
        hover:from-blue-500
        hover:to-cyan-400
        disabled:cursor-not-allowed
        disabled:opacity-50
      "
    >
      {children}
    </button>
  );
}